import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  HiComputerDesktop, 
  HiTruck, 
  HiClock, 
  HiCurrencyDollar,
  HiChartBar 
} from 'react-icons/hi2';

const API_URL = 'http://localhost:5000/api';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalSlots: 0,
    occupiedSlots: 0,
    availableSlots: 0,
    activeRecords: 0,
    todayRevenue: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [slotsRes, recordsRes, revenueRes] = await Promise.all([
        axios.get(`${API_URL}/slots`, { headers }),
        axios.get(`${API_URL}/records/active`, { headers }),
        axios.get(`${API_URL}/reports/daily`, { headers })
      ]);

      const slots = slotsRes.data;
      const occupied = slots.filter(slot => slot.slotStatus === 'Occupied').length;

      setStats({
        totalSlots: slots.length,
        occupiedSlots: occupied,
        availableSlots: slots.length - occupied,
        activeRecords: recordsRes.data.length,
        todayRevenue: revenueRes.data.totalRevenue || 0
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Slots',
      value: stats.totalSlots,
      icon: HiComputerDesktop,
      color: 'bg-blue-500',
      link: '/slots'
    },
    {
      title: 'Available Slots',
      value: stats.availableSlots,
      icon: HiComputerDesktop,
      color: 'bg-green-500',
      link: '/slots'
    },
    {
      title: 'Occupied Slots',
      value: stats.occupiedSlots,
      icon: HiComputerDesktop,
      color: 'bg-yellow-500',
      link: '/slots'
    },
    {
      title: 'Active Vehicles',
      value: stats.activeRecords,
      icon: HiTruck,
      color: 'bg-purple-500',
      link: '/records'
    },
    {
      title: "Today's Revenue",
      value: `$${stats.todayRevenue}`,
      icon: HiCurrencyDollar,
      color: 'bg-indigo-500',
      link: '/payments'
    }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-800">Dashboard</h1>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {statCards.map((card, index) => (
          <Link
            key={index}
            to={card.link}
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center">
              <div className={`p-3 rounded-full ${card.color} bg-opacity-10`}>
                <card.icon className={`h-6 w-6 ${card.color.replace('bg-', 'text-')}`} />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-500">{card.title}</p>
                <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/records"
            className="p-4 border rounded-lg hover:bg-gray-50 transition-colors text-center"
          >
            <HiClock className="h-8 w-8 mx-auto text-blue-600 mb-2" />
            <span className="text-sm font-medium text-gray-700">New Entry</span>
          </Link>
          <Link
            to="/payments"
            className="p-4 border rounded-lg hover:bg-gray-50 transition-colors text-center"
          >
            <HiCurrencyDollar className="h-8 w-8 mx-auto text-green-600 mb-2" />
            <span className="text-sm font-medium text-gray-700">Process Payment</span>
          </Link>
          <Link
            to="/reports"
            className="p-4 border rounded-lg hover:bg-gray-50 transition-colors text-center"
          >
            <HiChartBar className="h-8 w-8 mx-auto text-purple-600 mb-2" />
            <span className="text-sm font-medium text-gray-700">View Reports</span>
          </Link>
        </div>
      </div>

      {/* Recent Activity Section - Optional */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Entries */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Entries</h3>
          <p className="text-gray-500 text-center py-4">No recent entries</p>
        </div>

        {/* Recent Payments */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Payments</h3>
          <p className="text-gray-500 text-center py-4">No recent payments</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;