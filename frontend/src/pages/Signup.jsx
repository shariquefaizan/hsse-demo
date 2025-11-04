import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Swal from "sweetalert2";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export default function Signup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    name: "",
    email: searchParams.get("email") || "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [invitationToken, setInvitationToken] = useState(searchParams.get("token") || "");
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [tokenError, setTokenError] = useState("");

  useEffect(() => {
    const token = searchParams.get("token");
    const email = searchParams.get("email");
    
    if (token) {
      verifyInvitation(token);
    } else {
      // No token = direct signup not allowed
      setTokenError("Registration requires an invitation. Please contact your administrator.");
    }
    
    if (email) {
      setForm(prev => ({ ...prev, email }));
    }
  }, [searchParams]);

  const verifyInvitation = async (token) => {
    setVerifyingToken(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-invitation/${token}`);
      const data = await res.json();
      
      if (data.success) {
        setInvitationToken(token);
        setForm(prev => ({ ...prev, email: data.email }));
        setTokenError("");
      } else {
        setTokenError(data.message || "Invalid invitation link");
      }
    } catch (err) {
      setTokenError("Error verifying invitation");
    } finally {
      setVerifyingToken(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const showToast = (icon, title) => {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon,
      title,
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
    });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    // Validation
    if (form.password.length < 6) {
      showToast("error", "Password must be at least 6 characters");
      setLoading(false);
      return;
    }

    if (form.password !== form.confirmPassword) {
      showToast("error", "Passwords do not match");
      setLoading(false);
      return;
    }

    if (!invitationToken) {
      showToast("error", "Invalid invitation");
      setLoading(false);
      return;
    }

    try {
      console.log('📝 Attempting signup:', form.email);
      
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          invitationToken: invitationToken,
        }),
      });
      
      const data = await res.json();
      console.log('📬 Signup response:', data);
      
      if (!data.success) {
        throw new Error(data.message || "Signup failed");
      }

      // Show success message
      await Swal.fire({
        icon: "success",
        title: "Account Created!",
        html: `
          <div style="text-align: left; padding: 10px;">
            <p>✅ Welcome <strong>${form.name}</strong>!</p>
            <p>📧 A welcome email has been sent to:</p>
            <p style="background: #f0f0f0; padding: 10px; border-radius: 5px; margin: 10px 0;">
              <strong>${form.email}</strong>
            </p>
            <p>🔑 You can now login with your credentials.</p>
            <hr style="margin: 15px 0;">
            <p style="font-size: 0.9em; color: #666;">
              <strong>Your Role:</strong> Employee<br>
              <strong>Email:</strong> ${form.email}
            </p>
          </div>
        `,
        confirmButtonText: "Go to Login",
        confirmButtonColor: "#2563eb",
      });
      
      // Navigate to login
      navigate("/login");
    } catch (err) {
      console.error('❌ Signup error:', err);
      showToast("error", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-2xl">
        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-gray-800">Create Account</h2>
          <p className="text-gray-600 mt-2">Join HSSE Compliance System as Employee</p>
        </div>

        {verifyingToken && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 text-center">
            <p className="text-blue-700">⏳ Verifying invitation...</p>
          </div>
        )}

        {tokenError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <p className="text-red-700 font-medium">❌ {tokenError}</p>
            <p className="text-sm text-red-600 mt-2">Please contact your administrator for an invitation link.</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name *
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              disabled={loading || !!tokenError || verifyingToken}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition disabled:bg-gray-100 disabled:cursor-not-allowed"
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address *
            </label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              disabled={true} // Always disabled - comes from invitation
              className="w-full border border-gray-300 rounded-lg p-3 bg-gray-100 cursor-not-allowed"
              placeholder="your.email@example.com"
            />
            <p className="text-xs text-gray-500 mt-1">Email provided in invitation</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password *
            </label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={6}
              disabled={loading || !!tokenError || verifyingToken}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition disabled:bg-gray-100 disabled:cursor-not-allowed"
              placeholder="Minimum 6 characters"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Confirm Password *
            </label>
            <input
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              required
              disabled={loading || !!tokenError || verifyingToken}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition disabled:bg-gray-100 disabled:cursor-not-allowed"
              placeholder="Re-enter your password"
            />
          </div>

          {invitationToken && !tokenError && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-sm text-green-800">
                ✅ Valid invitation - you can proceed with registration
              </p>
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> You will be registered as an <strong>Employee</strong>. 
              A welcome email will be sent to your email address.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || !!tokenError || verifyingToken}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition font-semibold text-lg shadow-lg hover:shadow-xl"
          >
            {loading ? "Creating Account..." : "Sign Up"}
          </button>
        </form>

        <p className="text-sm text-center mt-6 text-gray-600">
          Already have an account?{" "}
          <span
            onClick={() => navigate("/login")}
            className="text-blue-600 font-semibold cursor-pointer hover:underline"
          >
            Login here
          </span>
        </p>
      </div>
    </div>
  );
}
