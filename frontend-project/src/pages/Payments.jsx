import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  FiPlus, 
  FiX, 
  FiDollarSign, 
  FiCreditCard, 
  FiSearch,
  FiFilter,
  FiDownload,
  FiCalendar,
  FiTrendingUp,
  FiPieChart
} from 'react-icons/fi';

const API_URL = 'http://localhost:5000/api';

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [completedRecords, setCompletedRecords] = useState([]);
  const [formData, setFormData] = useState({
    record: '',
    amountPaid: '',
    paymentMethod: 'Cash'
  });
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMethod, setFilterMethod] = useState('all');
  const [dateRange, setDateRange] = useState('today');
  const [showFilters, setShowFilters] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    cashTotal: 0,
    cardTotal: 0,
    onlineTotal: 0,
    todayRevenue: 0,
    averagePerTransaction: 0
  });

  useEffect(() => {
    fetchPayments();
    fetchCompletedRecords();
  }, []);

  useEffect(() => {
    calculateStats();
  }, [payments]);

  const fetchPayments = async () => {
    try {
      const response = await axios.get(`${API_URL}/payments`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setPayments(response.data);
    } catch (error) {
      console.error('Error fetching payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCompletedRecords = async () => {
    try {
      const response = await axios.get(`${API_URL}/records`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const completed = response.data.filter(record => 
        record.exitTime && record.totalAmount > 0
      );
      
      const paymentsRes = await axios.get(`${API_URL}/payments`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      const paidRecordIds = paymentsRes.data.map(p => p.record?._id);
      const unpaidRecords = completed.filter(record => !paidRecordIds.includes(record._id));
      
      setCompletedRecords(unpaidRecords);
    } catch (error) {
      console.error('Error fetching records:', error);
    }
  };

  const calculateStats = () => {
    const total = payments.reduce((sum, p) => sum + p.amountPaid, 0);
    const cash = payments.filter(p => p.paymentMethod === 'Cash').reduce((sum, p) => sum + p.amountPaid, 0);
    const card = payments.filter(p => p.paymentMethod === 'Card').reduce((sum, p) => sum + p.amountPaid, 0);
    const online = payments.filter(p => p.paymentMethod === 'Online').reduce((sum, p) => sum + p.amountPaid, 0);
    
    const today = new Date().toDateString();
    const todayPayments = payments.filter(p => new Date(p.paymentDate).toDateString() === today);
    const todayTotal = todayPayments.reduce((sum, p) => sum + p.amountPaid, 0);
    
    const avg = payments.length > 0 ? total / payments.length : 0;

    setStats({
      totalRevenue: total,
      cashTotal: cash,
      cardTotal: card,
      onlineTotal: online,
      todayRevenue: todayTotal,
      averagePerTransaction: avg
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setProcessingPayment(true);
    try {
      await axios.post(`${API_URL}/payments`, formData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setShowPaymentModal(false);
      setFormData({ record: '', amountPaid: '', paymentMethod: 'Cash' });
      setSelectedRecord(null);
      await fetchPayments();
      await fetchCompletedRecords();
      alert('Payment processed successfully!');
    } catch (error) {
      console.error('Error processing payment:', error);
      alert(error.response?.data?.message || 'Error processing payment. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleRecordSelect = (recordId) => {
    const record = completedRecords.find(r => r._id === recordId);
    setSelectedRecord(record);
    if (record) {
      setFormData({
        ...formData,
        record: recordId,
        amountPaid: record.totalAmount.toString()
      });
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  // Updated to RWF currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('rw-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Format amount without currency symbol for display in inputs
  const formatAmount = (amount) => {
    return new Intl.NumberFormat('rw-RW', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatShortDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const filterPayments = () => {
    let filtered = [...payments];
    
    if (filterMethod !== 'all') {
      filtered = filtered.filter(p => p.paymentMethod === filterMethod);
    }
    
    const now = new Date();
    if (dateRange === 'today') {
      const today = now.toDateString();
      filtered = filtered.filter(p => new Date(p.paymentDate).toDateString() === today);
    } else if (dateRange === 'week') {
      const weekAgo = new Date(now.setDate(now.getDate() - 7));
      filtered = filtered.filter(p => new Date(p.paymentDate) >= weekAgo);
    } else if (dateRange === 'month') {
      const monthAgo = new Date(now.setMonth(now.getMonth() - 1));
      filtered = filtered.filter(p => new Date(p.paymentDate) >= monthAgo);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.record?.car?.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.record?.car?.driverName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.paymentMethod?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return filtered;
  };

  const exportToCSV = () => {
    const filtered = filterPayments();
    const csvData = filtered.map(p => ({
      Date: formatShortDate(p.paymentDate),
      'Plate Number': p.record?.car?.plateNumber || 'N/A',
      Driver: p.record?.car?.driverName || 'N/A',
      Amount: p.amountPaid,
      Method: p.paymentMethod
    }));
    
    const csv = [
      ['Date', 'Plate Number', 'Driver', 'Amount (RWF)', 'Method'],
      ...csvData.map(row => [row.Date, row['Plate Number'], row.Driver, row.Amount, row.Method])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const getPaymentMethodColor = (method) => {
    switch(method) {
      case 'Cash': return 'bg-green-100 text-green-800';
      case 'Card': return 'bg-blue-100 text-blue-800';
      case 'Online': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentMethodIcon = (method) => {
    switch(method) {
      case 'Cash': return <FiDollarSign className="h-4 w-4" />;
      case 'Card': return <FiCreditCard className="h-4 w-4" />;
      default: return <FiTrendingUp className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const filteredPayments = filterPayments();

  return (
    <div className="space-y-6">
      {/* Header with Title and Create Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Payments Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Total Payments: {payments.length} | Total Revenue: {formatCurrency(stats.totalRevenue)}
          </p>
        </div>
        
        <div className="flex gap-3">
          {/* Search Bar */}
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search payments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Filter Button */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <FiFilter className="h-5 w-5 mr-2 text-gray-600" />
            Filters
          </button>

          {/* Export Button */}
          <button
            onClick={exportToCSV}
            className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <FiDownload className="h-5 w-5 mr-2 text-gray-600" />
            Export
          </button>

          {/* Create New Payment Button */}
          <button
            onClick={() => {
              setFormData({ record: '', amountPaid: '', paymentMethod: 'Cash' });
              setSelectedRecord(null);
              setShowPaymentModal(true);
            }}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200"
            disabled={completedRecords.length === 0}
          >
            <FiPlus className="h-5 w-5 mr-2" />
            Process Payment
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-white rounded-lg shadow p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Method
              </label>
              <select
                value={filterMethod}
                onChange={(e) => setFilterMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Methods</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Online">Online</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date Range
              </label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="today">Today</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
                <option value="all">All Time</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setFilterMethod('all');
                  setDateRange('today');
                  setSearchTerm('');
                }}
                className="px-4 py-2 text-sm text-blue-600 hover:text-blue-800"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Revenue</p>
              <p className="text-2xl font-semibold text-gray-900">{formatCurrency(stats.totalRevenue)}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <FiDollarSign className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Today's Revenue</p>
              <p className="text-2xl font-semibold text-green-600">{formatCurrency(stats.todayRevenue)}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <FiTrendingUp className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Avg. per Transaction</p>
              <p className="text-2xl font-semibold text-purple-600">{formatCurrency(stats.averagePerTransaction)}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <FiPieChart className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Pending Payments</p>
              <p className="text-2xl font-semibold text-orange-600">{completedRecords.length}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <FiCalendar className="h-6 w-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Payment Method Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Cash</span>
            <span className="text-sm text-gray-500">{payments.filter(p => p.paymentMethod === 'Cash').length} transactions</span>
          </div>
          <p className="text-lg font-semibold text-gray-900">{formatCurrency(stats.cashTotal)}</p>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-green-600 h-2 rounded-full" 
              style={{ width: `${stats.totalRevenue ? (stats.cashTotal / stats.totalRevenue * 100) : 0}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Card</span>
            <span className="text-sm text-gray-500">{payments.filter(p => p.paymentMethod === 'Card').length} transactions</span>
          </div>
          <p className="text-lg font-semibold text-gray-900">{formatCurrency(stats.cardTotal)}</p>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full" 
              style={{ width: `${stats.totalRevenue ? (stats.cardTotal / stats.totalRevenue * 100) : 0}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Online</span>
            <span className="text-sm text-gray-500">{payments.filter(p => p.paymentMethod === 'Online').length} transactions</span>
          </div>
          <p className="text-lg font-semibold text-gray-900">{formatCurrency(stats.onlineTotal)}</p>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-purple-600 h-2 rounded-full" 
              style={{ width: `${stats.totalRevenue ? (stats.onlineTotal / stats.totalRevenue * 100) : 0}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900">Payment History</h2>
          <p className="text-sm text-gray-500">
            Showing {filteredPayments.length} of {payments.length} payments
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Plate Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Driver
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Duration
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount (RWF)
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Method
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Reference
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-500">
                      <FiDollarSign className="h-12 w-12 mb-3 text-gray-400" />
                      <p className="text-lg font-medium">No payments found</p>
                      <p className="text-sm mt-1">
                        {completedRecords.length > 0 
                          ? 'Click "Process Payment" to record a new payment'
                          : 'No pending payments at the moment'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment) => (
                  <tr key={payment._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{formatShortDate(payment.paymentDate)}</div>
                      <div className="text-xs text-gray-400">
                        {new Date(payment.paymentDate).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {payment.record?.car?.plateNumber || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {payment.record?.car?.driverName || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {payment.record?.duration ? `${payment.record.duration} hours` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      {formatCurrency(payment.amountPaid)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 inline-flex items-center text-xs leading-5 font-semibold rounded-full ${getPaymentMethodColor(payment.paymentMethod)}`}>
                        {getPaymentMethodIcon(payment.paymentMethod)}
                        <span className="ml-1">{payment.paymentMethod}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      #{payment._id.slice(-6).toUpperCase()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Process New Payment</h3>
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setFormData({ record: '', amountPaid: '', paymentMethod: 'Cash' });
                  setSelectedRecord(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            {/* Pending Payments Info */}
            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                <span className="font-medium">Pending Payments:</span> {completedRecords.length}
              </p>
              <p className="text-xs text-blue-600 mt-1">
                Select a record to process payment
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-medium mb-2">
                  Select Parking Record *
                </label>
                <select
                  value={formData.record}
                  onChange={(e) => handleRecordSelect(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select a record</option>
                  {completedRecords.map(record => (
                    <option key={record._id} value={record._id}>
                      {record.car?.plateNumber} - {formatCurrency(record.totalAmount)} ({record.duration} hrs)
                    </option>
                  ))}
                </select>
                {completedRecords.length === 0 && (
                  <p className="mt-1 text-xs text-red-600">
                    No pending payments. All completed records have been paid.
                  </p>
                )}
              </div>

              {selectedRecord && (
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Parking Details</h4>
                  <div className="space-y-1 text-sm">
                    <p className="text-gray-600">
                      <span className="font-medium">Vehicle:</span> {selectedRecord.car?.plateNumber}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Driver:</span> {selectedRecord.car?.driverName}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Duration:</span> {selectedRecord.duration} hours
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Entry:</span> {formatDate(selectedRecord.entryTime)}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Exit:</span> {formatDate(selectedRecord.exitTime)}
                    </p>
                    <div className="border-t pt-2 mt-2">
                      <p className="text-gray-900 font-medium">
                        Total Amount: {formatCurrency(selectedRecord.totalAmount)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-medium mb-2">
                  Amount (RWF) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">RWF</span>
                  <input
                    type="number"
                    step="1"
                    value={formData.amountPaid}
                    onChange={(e) => setFormData({...formData, amountPaid: e.target.value})}
                    className="w-full pl-16 pr-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    min="0"
                  />
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-gray-700 text-sm font-medium mb-2">
                  Payment Method *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['Cash', 'Card', 'Online'].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setFormData({...formData, paymentMethod: method})}
                      className={`flex items-center justify-center px-3 py-2 border rounded-lg text-sm ${
                        formData.paymentMethod === method
                          ? method === 'Cash' 
                            ? 'bg-green-50 border-green-500 text-green-700'
                            : method === 'Card'
                            ? 'bg-blue-50 border-blue-500 text-blue-700'
                            : 'bg-purple-50 border-purple-500 text-purple-700'
                          : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {method === 'Cash' && <FiDollarSign className="h-4 w-4 mr-1" />}
                      {method === 'Card' && <FiCreditCard className="h-4 w-4 mr-1" />}
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowPaymentModal(false);
                    setFormData({ record: '', amountPaid: '', paymentMethod: 'Cash' });
                    setSelectedRecord(null);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingPayment || completedRecords.length === 0}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:bg-blue-300 flex items-center"
                >
                  {processingPayment ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    'Process Payment'
                  )}
                </button>
              </div>
            </form>

            {/* Quick Actions */}
            {completedRecords.length === 0 && (
              <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
                <p className="text-sm text-yellow-800 font-medium mb-2">No pending payments</p>
                <a 
                  href="/records" 
                  className="text-sm text-blue-600 hover:underline block"
                >
                  → Go to Records to complete parking sessions
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;