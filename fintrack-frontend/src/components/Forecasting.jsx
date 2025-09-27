import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/card';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Forecasting = ({ translations }) => {
    const { token } = useAuth();
    const [forecastData, setForecastData] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchForecast = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const response = await fetch('/api/forecast', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });
            if (response.ok) {
                const data = await response.json();
                setForecastData(data);
            } else {
                toast.error(translations.fetchForecastError || 'Failed to fetch forecast data.');
            }
        } catch (error) {
            console.error('Error fetching forecast:', error);
            toast.error(translations.networkError || 'Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchForecast();
    }, [token]);

    if (loading) {
        return <p>{translations.loadingForecast || 'Loading forecast...'}</p>;
    }

    if (!forecastData) {
        return <p>{translations.noForecastData || 'No forecast data available.'}</p>;
    }

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold">{translations.financialForecast || 'Financial Forecast'}</h2>
            <Card>
                <CardHeader>
                    <CardTitle>{translations.projectedBalance || 'Projected Balance'}</CardTitle>
                    <CardDescription>{translations.basedOnSpending || 'Based on your average daily spending over the last 30 days.'}</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>{translations.averageDailySpending || 'Average Daily Spending'}: {forecastData.average_daily_spending}</p>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <LineChart
                                data={forecastData.forecast}
                                margin={{
                                    top: 5,
                                    right: 30,
                                    left: 20,
                                    bottom: 5,
                                }}
                            >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="date" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Line type="monotone" dataKey="projected_balance" stroke="#8884d8" activeDot={{ r: 8 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default Forecasting;
