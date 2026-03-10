import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  HomeIcon,
  ComputerDesktopIcon,
  TruckIcon,
  ClockIcon,
  CreditCardIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';

const navigation = [
  { name: 'Dashboard', to: '/dashboard', icon: HomeIcon },
  { name: 'Parking Slots', to: '/slots', icon: ComputerDesktopIcon },
  { name: 'Cars', to: '/cars', icon: TruckIcon },
  { name: 'Records', to: '/records', icon: ClockIcon },
  { name: 'Payments', to: '/payments', icon: CreditCardIcon },
  { name: 'Reports', to: '/reports', icon: ChartBarIcon },
];

const Sidebar = () => {
  return (
    <div className="w-64 bg-white shadow-lg">
      <div className="h-16 flex items-center justify-center border-b">
        <h1 className="text-xl font-bold text-gray-800">PSSMS</h1>
      </div>
      <nav className="mt-6">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center px-6 py-3 text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors ${
                isActive ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600' : ''
              }`
            }
          >
            <item.icon className="h-5 w-5 mr-3" />
            {item.name}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default Sidebar;