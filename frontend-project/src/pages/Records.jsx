import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiPlus, FiX, FiCheck, FiClock, FiSearch } from 'react-icons/fi';

const API_URL = 'http://localhost:5000/api';

const Records = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [cars, setCars] = useState([]);
  const [slots, setSlots] = useState([]);
  const [formData, setFormData] = useState({
    car: '',
    slot: ''
  });
  const [processingExit, setProcessingExit] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all'); // all, active, completed

  useEffect(() => {
    fetchRecords();
    fetchCars();
    fetchAvailableSlots();
  }, []);

  const fetchRecords = async () => {
    try {
      const response = await axios.get(`${API_URL}/records`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setRecords(response.data);
    } catch (error) {
      console.error('Error fetching records:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCars = async () => {
    try {
      const response = await axios.get(`${API_URL}/cars`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setCars(response.data);
    } catch (error) {
      console.error('Error fetching cars:', error);
    }
  };

  const fetchAvailableSlots = async () => {
    try {
      const response = await axios.get(`${API_URL}/slots`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const availableSlots = response.data.filter(slot => slot.slotStatus === 'Available');
      setSlots(availableSlots);
    } catch (error) {
      console.error('Error fetching slots:', error);
    }
  };

  const handleNewEntry = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/records`, formData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setShowEntryModal(false);
      setFormData({ car: '', slot: '' });
      fetchRecords();
      fetchAvailableSlots();
    } catch (error) {
      console.error('Error creating entry:', error);
      alert(error.response?.data?.message || 'Error creating entry. Please try again.');
    }
  };

  const handleExit = async (recordId) => {
    if (window.confirm('Process exit for this vehicle?')) {
      setProcessingExit(true);
      try {
        await axios.put(`${API_URL}/records/${recordId}/exit`, {}, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        fetchRecords();
        fetchAvailableSlots();
      } catch (error) {
        console.error('Error processing exit:', error);
        alert('Error processing exit. Please try again.');
      } finally {
        setProcessingExit(false);
      }
    }
  };

  const formatDuration = (entryTime, exitTime) => {
    const start = new Date(entryTime);
    const end = exitTime ? new Date(exitTime) : new Date();
    const hours = Math.floor((end - start) / (1000 * 60 * 60));
    const minutes = Math.floor(((end - start) % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const filterRecords = () => {
    let filtered = records;
    
    // Apply status filter
    if (filter === 'active') {
      filtered = filtered.filter(record => !record.exitTime);
    } else if (filter === 'completed') {
      filtered = filtered.filter(record => record.exitTime);
    }
    
    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(record => 
        record.car?.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.car?.driverName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `Slot ${record.slot?.slotNumber}`.includes(searchTerm)
      );
    }
    
    return filtered;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const activeRecords = records.filter(record => !record.exitTime);
  const completedRecords = records.filter(record => record.exitTime);
  const filteredRecords = filterRecords();

  return (
    <div className="space-y-6">
      {/* Header with Title and Create Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">Parking Records</h1>
          <p className="text-sm text-gray-500 mt-1">
            Active: {activeRecords.length} | Completed: {completedRecords.length}
          </p>
        </div>
        
        <div className="flex gap-3">
          {/* Search Bar */}
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search records..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Create New Record Button */}
          <button
            onClick={() => {
              setFormData({ car: '', slot: '' });
              setShowEntryModal(true);
            }}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200"
            disabled={slots.length === 0}
          >
            <FiPlus className="h-5 w-5 mr-2" />
            Create New Record
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-2 border-b border-gray-200">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 text-sm font-medium ${
            filter === 'all'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          All Records
        </button>
        <button
          onClick={() => setFilter('active')}
          className={`px-4 py-2 text-sm font-medium ${
            filter === 'active'
              ? 'text-green-600 border-b-2 border-green-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Active
        </button>
        <button
          onClick={() => setFilter('completed')}
          className={`px-4 py-2 text-sm font-medium ${
            filter === 'completed'
              ? 'text-gray-600 border-b-2 border-gray-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Completed
        </button>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Slot
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Plate Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Driver
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Entry Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Exit Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Duration
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-8 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-500">
                      <FiClock className="h-12 w-12 mb-3 text-gray-400" />
                      <p className="text-lg font-medium">No records found</p>
                      <p className="text-sm mt-1">
                        {slots.length === 0 
                          ? 'No available slots at the moment'
                          : 'Click "Create New Record" to start a new parking session'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => (
                  <tr key={record._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        !record.exitTime 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {!record.exitTime ? 'Active' : 'Completed'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      Slot {record.slot?.slotNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.car?.plateNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {record.car?.driverName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDateTime(record.entryTime)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {record.exitTime ? formatDateTime(record.exitTime) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {record.exitTime 
                        ? `${record.duration} hours`
                        : formatDuration(record.entryTime)
                      }
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      ${record.totalAmount || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {!record.exitTime && (
                        <button
                          onClick={() => handleExit(record._id)}
                          disabled={processingExit}
                          className="flex items-center text-green-600 hover:text-green-900 disabled:text-green-300"
                        >
                          <FiCheck className="h-5 w-5 mr-1" />
                          Process Exit
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Records</p>
              <p className="text-2xl font-semibold text-gray-900">{records.length}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <FiClock className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active Vehicles</p>
              <p className="text-2xl font-semibold text-green-600">{activeRecords.length}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <FiCheck className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Available Slots</p>
              <p className="text-2xl font-semibold text-blue-600">{slots.length}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <FiPlus className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* New Entry Modal */}
      {showEntryModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Create New Parking Record</h3>
              <button
                onClick={() => {
                  setShowEntryModal(false);
                  setFormData({ car: '', slot: '' });
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
            
            {/* Quick Stats in Modal */}
            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                <span className="font-medium">Available Slots:</span> {slots.length}
              </p>
              <p className="text-sm text-blue-800 mt-1">
                <span className="font-medium">Registered Cars:</span> {cars.length}
              </p>
            </div>

            <form onSubmit={handleNewEntry}>
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-medium mb-2">
                  Select Car *
                </label>
                <select
                  value={formData.car}
                  onChange={(e) => setFormData({...formData, car: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select a car</option>
                  {cars.map(car => (
                    <option key={car._id} value={car._id}>
                      {car.plateNumber} - {car.driverName}
                    </option>
                  ))}
                </select>
                {cars.length === 0 && (
                  <p className="mt-1 text-xs text-red-600">
                    No cars registered. Please add a car first.
                  </p>
                )}
              </div>
              
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-medium mb-2">
                  Select Slot *
                </label>
                <select
                  value={formData.slot}
                  onChange={(e) => setFormData({...formData, slot: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select a slot</option>
                  {slots.map(slot => (
                    <option key={slot._id} value={slot._id}>
                      Slot {slot.slotNumber}
                    </option>
                  ))}
                </select>
                {slots.length === 0 && (
                  <p className="mt-1 text-xs text-red-600">
                    No available slots at the moment.
                  </p>
                )}
              </div>

              <div className="mb-6">
                <label className="block text-gray-700 text-sm font-medium mb-2">
                  Entry Time
                </label>
                <input
                  type="text"
                  value={new Date().toLocaleString()}
                  disabled
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-500"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Entry time will be set automatically to current time
                </p>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowEntryModal(false);
                    setFormData({ car: '', slot: '' });
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:bg-blue-300"
                  disabled={slots.length === 0 || cars.length === 0}
                >
                  Create Record
                </button>
              </div>
            </form>

            {/* Quick Actions */}
            {(cars.length === 0 || slots.length === 0) && (
              <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
                <p className="text-sm text-yellow-800 font-medium mb-2">Quick Actions:</p>
                {cars.length === 0 && (
                  <a 
                    href="/cars" 
                    className="text-sm text-blue-600 hover:underline block mb-1"
                  >
                    → Add a new car
                  </a>
                )}
                {slots.length === 0 && (
                  <a 
                    href="/slots" 
                    className="text-sm text-blue-600 hover:underline block"
                  >
                    → Check available slots
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Records;