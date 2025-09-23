import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/card';
import BudgetForm from '../components/BudgetForm';
import BudgetDashboardComponent from '../components/BudgetDashboard'; // Renamed to avoid conflict
import useTranslations from '../hooks/useTranslations';
import { Plus, LayoutDashboard } from 'lucide-react';
import { toast } from 'sonner';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import Sidebar from '@/components/Sidebar';
import Goals from '@/components/Goals';
import Notifications from '@/components/Notifications';
import Forecasting from '@/components/Forecasting';

const Dashboard = () => {
    const { user, logout, token } = useAuth();
    const { translations } = useTranslations();
    const [budgets, setBudgets] = useState([]);
    const [selectedBudget, setSelectedBudget] = useState(null);
    const [showBudgetForm, setShowBudgetForm] = useState(false);
    const [loadingBudgets, setLoadingBudgets] = useState(true);
    const [activeView, setActiveView] = useState('dashboard');

    const fetchBudgets = async () => {
        if (!token) {
            console.log('fetchBudgets: Token is missing, not fetching budgets.');
            setLoadingBudgets(false);
            return;
        }
        console.log('fetchBudgets: Token is present, fetching budgets.', token);
        setLoadingBudgets(true);
        try {
            const response = await fetch('/api/budgets', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });
            if (response.ok) {
                const data = await response.json();
                setBudgets(data);
                if (data.length > 0) {
                    setSelectedBudget(data[0]); // Select the most recent budget by default
                } else {
                    setSelectedBudget(null);
                    setShowBudgetForm(true); // Show form if no budgets exist
                }
            } else {
                toast.error(translations.fetchBudgetsError || 'Failed to fetch budgets.');
            }
        } catch (error) {
            console.error('Error fetching budgets:', error);
            toast.error(translations.networkError || 'Network error. Please try again.');
        } finally {
            setLoadingBudgets(false);
        }
    };

    useEffect(() => {
        fetchBudgets();
    }, [token]); // Re-fetch budgets when token changes (login/logout)

    const handleBudgetCreated = (newBudget) => {
        setBudgets((prevBudgets) => [newBudget, ...prevBudgets]);
        setSelectedBudget(newBudget);
        setShowBudgetForm(false);
        setActiveView('dashboard');
        toast.success(translations.budgetCreated || 'Budget created successfully!');
    };

    const handleBudgetUpdated = (updatedBudget) => {
        // Re-fetch all budgets to ensure consistency and updated summary
        fetchBudgets();
        toast.success(translations.budgetUpdated || 'Budget updated successfully!');
    };

    const handleBudgetSelect = (budget) => {
        setSelectedBudget(budget);
        setActiveView('dashboard');
    }

    if (loadingBudgets) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
                <p>{translations.loading || 'Loading...'}</p>
            </div>
        );
    }

    return (
        <ResizablePanelGroup direction="horizontal" className="min-h-screen">
            <ResizablePanel defaultSize={20}>
                <Sidebar activeView={activeView} setActiveView={setActiveView} />
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={80}>
                <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-8">
                    <div className="flex justify-between items-center mb-8">
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{translations.dashboard || 'Dashboard'}</h1>
                        <div className="flex space-x-2">
                            {budgets.length > 0 && !showBudgetForm && (
                                <Button onClick={() => setShowBudgetForm(true)} variant="outline">
                                    <Plus className="h-4 w-4 mr-2" />
                                    {translations.createBudget || 'Create New Budget'}
                                </Button>
                            )}
                            {showBudgetForm && (
                                <Button onClick={() => setShowBudgetForm(false)} variant="outline">
                                    <LayoutDashboard className="h-4 w-4 mr-2" />
                                    {translations.viewDashboard || 'View Current Budget'}
                                </Button>
                            )}
                            <Button onClick={logout} variant="outline">{translations.logout || 'Logout'}</Button>
                        </div>
                    </div>

                    {activeView === 'dashboard' && (
                        <>
                            <Card className="mb-8">
                                <CardHeader>
                                    <CardTitle>{translations.welcome || 'Welcome,'} {user ? user.username : 'Guest'}!</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-gray-700 dark:text-gray-300">{translations.dashboardDescription || 'This is your personal finance dashboard. Here you can manage your budgets, track expenses, and gain insights into your financial health.'}</p>
                                    {!budgets.length && (
                                        <p className="mt-4 text-gray-700 dark:text-gray-300">{translations.noBudgetPrompt || 'Start by creating your first budget.'}</p>
                                    )}
                                </CardContent>
                            </Card>

                            {showBudgetForm ? (
                                <BudgetForm onBudgetCreated={handleBudgetCreated} translations={translations} token={token} />
                            ) : (
                                selectedBudget ? (
                                    <BudgetDashboardComponent budget={selectedBudget} onBudgetUpdated={handleBudgetUpdated} translations={translations} token={token} />
                                ) : (
                                    <Card className="w-full max-w-4xl mx-auto">
                                        <CardContent className="flex items-center justify-center h-64">
                                            <p className="text-muted-foreground">{translations.noBudgetSelected || 'No budget selected. Create a new budget or select from your list.'}</p>
                                        </CardContent>
                                    </Card>
                                )
                            )}
                        </>
                    )}

                    {activeView === 'budgets' && (
                        <Card className="mt-8">
                            <CardHeader>
                                <CardTitle>{translations.yourBudgets || 'Your Budgets'}</CardTitle>
                                <CardDescription>{translations.selectBudget || 'Select a budget to view or manage.'}</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {budgets.map((b) => (
                                        <Card
                                            key={b.id}
                                            className={`cursor-pointer hover:border-primary`}
                                            onClick={() => handleBudgetSelect(b)}
                                        >
                                            <CardHeader>
                                                <CardTitle>{b.name}</CardTitle>
                                                <CardDescription>{new Date(b.start_date).toLocaleDateString()} - {new Date(b.end_date).toLocaleDateString()}</CardDescription>
                                            </CardHeader>
                                            <CardContent>
                                                <p>{translations.totalAmount || 'Total Amount'}: {new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(b.total_amount)}</p>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {activeView === 'goals' && (
                        <Goals translations={translations} />
                    )}

                    {activeView === 'notifications' && (
                        <Notifications translations={translations} />
                    )}

                    {activeView === 'forecasting' && (
                        <Forecasting translations={translations} />
                    )}
                </div>
            </ResizablePanel>
        </ResizablePanelGroup>
    );
};

export default Dashboard;