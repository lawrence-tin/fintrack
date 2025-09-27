import React, { createContext, useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('access_token'));
    const [loading, setLoading] = useState(true); // New loading state
    const navigate = useNavigate();

    useEffect(() => {
        const verifyToken = async () => {
            if (token) {
                try {
                    const response = await fetch('/api/auth/verify', {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                        },
                    });

                    if (response.ok) {
                        const data = await response.json();
                        setUser(data.user); // Assuming backend returns user data on success
                    } else {
                        // Token invalid or expired
                        setToken(null);
                        setUser(null);
                        localStorage.removeItem('access_token');
                        navigate('/login'); // Redirect to login if token is invalid
                    }
                } catch (error) {
                    console.error('Token verification error:', error);
                    setToken(null);
                    setUser(null);
                    localStorage.removeItem('access_token');
                    navigate('/login'); // Redirect to login on network error during verification
                }
            }
            setLoading(false); // Set loading to false after verification attempt
        };

        verifyToken();
    }, [token, navigate]); // Add navigate to dependency array

    const login = async (username, password) => {
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (response.ok) {
                setToken(data.access_token);
                localStorage.setItem('access_token', data.access_token);
                setUser(data.user);
                navigate('/dashboard');
                return { success: true };
            } else {
                return { success: false, message: data.error || 'Login failed' };
            }
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: 'Network error or server unreachable' };
        }
    };

    const register = async (username, email, password) => {
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, email, password }),
            });

            const data = await response.json();

            if (response.ok) {
                setToken(data.access_token);
                localStorage.setItem('access_token', data.access_token);
                setUser(data.user);
                navigate('/dashboard');
                return { success: true };
            } else {
                return { success: false, message: data.error || 'Registration failed' };
            }
        } catch (error) {
            console.error('Registration error:', error);
            return { success: false, message: 'Network error or server unreachable' };
        }
    };

    const logout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('access_token');
        navigate('/login');
    };

    return (
        <AuthContext.Provider value={{ user, token, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    return useContext(AuthContext);
};
