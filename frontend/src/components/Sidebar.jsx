import React from 'react';
import { NavLink } from 'react-router-dom';
import { House, Upload, FileText } from 'lucide-react';

export default function Sidebar() {
  return (
    <div className="w-64 bg-white shadow-md flex flex-col">
      <div className="p-4 text-2xl font-bold border-b border-gray-200">
        HSSE Panel
      </div>
      <nav className="flex-1 p-4 space-y-2">
        <NavLink to="/home" className={({isActive}) => 
          `flex items-center gap-2 p-2 rounded-md ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'}`
        }>
          <House size={18}/>   Home
        </NavLink>

        <NavLink to="/dashboard" className={({isActive}) => 
          `flex items-center gap-2 p-2 rounded-md ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'}`
        }>
          <Upload size={18}/> Upload Docs
        </NavLink>

        <NavLink to="/added" className={({isActive}) => 
          `flex items-center gap-2 p-2 rounded-md ${isActive ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'}`
        }>
          <FileText size={18}/> Documents
        </NavLink>
      </nav>
    </div>
  );
}
