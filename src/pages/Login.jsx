import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import BASE_URL from "../config/Connection.jsx";
import { setUser } from "../redux/authSlice";

import "../css/Login.css";

function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const enteredUsername = username.trim();

    try {
      // Call Login API with actual user credentials
      const response = await fetch(
        `${BASE_URL}/api/BP_Integration/LoginAuth`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: enteredUsername,
            password: password,
          }),
        }
      );

      const result = await response.json();

      // Check API login response
      if (!response.ok || result.status !== 1 || !result.token) {
        setError(result.msg || "Invalid username or password");
        return;
      }
// Store JWT token in localStorage
      localStorage.setItem("token", result.token);

      // Direct type from DB ('O' | 'D' | 'C')
      const userType = (result.type || "C").trim().toUpperCase();

      // Store user details in Redux
      const loggedInUser = {
        type: userType, // 'O' | 'D' | 'C'
        name: result.contact_name || enteredUsername,
        username: enteredUsername,
        cust_name: result.cust_name,
        comp_name: result.comp_name,
        contact_name: result.contact_name,
        cust_code: result.cust_code,
      };

      dispatch(setUser(loggedInUser));

      // Navigate to Dashboard
      navigate("/dashboard");
    } catch (err) {
      console.error("Login Error:", err);
      setError("Unable to connect to API. Please check backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="logo-circle">🏭</div>

        <h1>IoT Portal</h1>

        <p className="subtitle">
          Industrial Monitoring & Management
        </p>

        <form onSubmit={handleLogin}>
          <label>Username</label>
          <input
            type="text"
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <div className="error">{error}</div>}

          <button
            type="submit"
            className="login-btn"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;