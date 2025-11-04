import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-white text-center p-3 text-sm text-gray-500 border-t">
      © {new Date().getFullYear()} HSSE Compliance System | Developed by Sharique Faizan
    </footer>
  );
}
