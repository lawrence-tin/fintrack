import React from 'react';
import { Button } from './ui/button';
import { LayoutDashboard, Wallet, Target, Bell, LineChart, List, Repeat } from 'lucide-react';

const Sidebar = ({ activeView, setActiveView, setIsSidebarOpen, translations }) => {
    const handleViewChange = (view) => {
        setActiveView(view);
        if (setIsSidebarOpen) {
            setIsSidebarOpen(false);
        }
    };

    return (
        <div className="h-full p-4 flex flex-col">
            <h2 className="text-2xl font-bold mb-4">FinTrack</h2>
            <nav className="flex flex-col space-y-2">
                <Button variant={activeView === 'dashboard' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => handleViewChange('dashboard')}>
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    {translations.dashboard || 'Dashboard'}
                </Button>
                <Button variant={activeView === 'budgets' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => handleViewChange('budgets')}>
                    <Wallet className="mr-2 h-4 w-4" />
                    {translations.budgets || 'Budgets'}
                </Button>
                <Button variant={activeView === 'transactions' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => handleViewChange('transactions')}>
                    <List className="mr-2 h-4 w-4" />
                    {translations.transactions || 'Transactions'}
                </Button>
                <Button variant={activeView === 'recurring-transactions' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => handleViewChange('recurring-transactions')}>
                    <Repeat className="mr-2 h-4 w-4" />
                    {translations.recurringTransactions || 'Recurring Transactions'}
                </Button>
                <Button variant={activeView === 'goals' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => handleViewChange('goals')}>
                    <Target className="mr-2 h-4 w-4" />
                    {translations.goals || 'Goals'}
                </Button>
                <Button variant={activeView === 'notifications' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => handleViewChange('notifications')}>
                    <Bell className="mr-2 h-4 w-4" />
                    {translations.notifications || 'Notifications'}
                </Button>
                <Button variant={activeView === 'forecasting' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => handleViewChange('forecasting')}>
                    <LineChart className="mr-2 h-4 w-4" />
                    {translations.forecasting || 'Forecasting'}
                </Button>
            </nav>
        </div>
    );
};

export default Sidebar;
