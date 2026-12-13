import { Mail } from 'lucide-react';

export default function Login() {
  const login = () => {
    window.location.href = `${import.meta.env.VITE_API_URL}/api/auth/google`;
  };
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-10 rounded-2xl shadow-xl text-center max-w-sm w-full">
        <div className="flex justify-center mb-4">
          <div className="bg-blue-100 p-4 rounded-full">
            <Mail className="w-10 h-10 text-blue-600" />
          </div>
        </div>
        <h1 className="text-2xl font-bold mb-2 text-gray-800">Email Scheduler</h1>
        <p className="text-gray-500 mb-6 text-sm">Schedule and manage your emails easily.</p>
        
        <button
          onClick={login}
          className="w-full bg-blue-600 text-white font-medium px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Sign in with Google
        </button>
      </div>
    </div>
  );
}