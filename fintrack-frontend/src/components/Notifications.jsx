import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { BellRing, CheckCircle } from 'lucide-react';

const Notifications = ({ translations }) => {
    const { token } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchNotifications = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const response = await fetch('/api/notifications', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });
            if (response.ok) {
                const data = await response.json();
                setNotifications(data);
            } else {
                toast.error(translations.fetchNotificationsError || 'Failed to fetch notifications.');
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
            toast.error(translations.networkError || 'Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, [token]);

    const handleMarkAsRead = async (notificationId) => {
        if (!token) {
            toast.error(translations.loginRequired || 'Please login first');
            return;
        }

        try {
            const response = await fetch(`/api/notifications/${notificationId}/read`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                toast.success(translations.notificationMarkedRead || 'Notification marked as read.');
                fetchNotifications(); // Re-fetch notifications to update the list
            } else {
                const errorData = await response.json();
                toast.error(errorData.error || (translations.markReadFailed || 'Failed to mark notification as read.'));
            }
        } catch (error) {
            console.error('Error marking notification as read:', error);
            toast.error(translations.networkError || 'Network error. Please try again.');
        }
    };

    if (loading) {
        return <p>{translations.loadingNotifications || 'Loading notifications...'}</p>;
    }

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold">{translations.yourNotifications || 'Your Notifications'}</h2>
            <div className="grid grid-cols-1 gap-4">
                {notifications.length === 0 ? (
                    <p>{translations.noNotifications || 'No notifications yet.'}</p>
                ) : (
                    notifications.map(notification => (
                        <Card key={notification.id} className={notification.read_status ? 'opacity-60' : ''}>
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle className="flex items-center">
                                    <BellRing className="mr-2 h-5 w-5" />
                                    {notification.message}
                                </CardTitle>
                                {!notification.read_status && (
                                    <Button variant="outline" size="sm" onClick={() => handleMarkAsRead(notification.id)}>
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                        {translations.markAsRead || 'Mark as Read'}
                                    </Button>
                                )}
                            </CardHeader>
                            <CardContent>
                                <CardDescription>
                                    {translations.type || 'Type'}: {notification.type} - 
                                    {new Date(notification.created_at).toLocaleString()}
                                </CardDescription>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
};

export default Notifications;
