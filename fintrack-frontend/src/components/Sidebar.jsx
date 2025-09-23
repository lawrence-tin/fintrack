import React from 'react';
import { Button } from './ui/button';
import { LayoutDashboard, Wallet, Target, Bell, LineChart } from 'lucide-react';

const Sidebar = ({ activeView, setActiveView }) => {
    return (
        <div className="h-full p-4 flex flex-col">
            <h2 className="text-2xl font-bold mb-4">FinTrack</h2>
            <nav className="flex flex-col space-y-2">
                <Button variant={activeView === 'dashboard' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => setActiveView('dashboard')}>
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    Dashboard
                </Button>
                <Button variant={activeView === 'budgets' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => setActiveView('budgets')}>
                    <Wallet className="mr-2 h-4 w-4" />
                    Budgets
                </Button>
                <Button variant={activeView === 'goals' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => setActiveView('goals')}>
                    <Target className="mr-2 h-4 w-4" />
                    Goals
                </Button>
                <Button variant={activeView === 'notifications' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => setActiveView('notifications')}>
                    <Bell className="mr-2 h-4 w-4" />
                    Notifications
                </Button>
                <Button variant={activeView === 'forecasting' ? 'secondary' : 'ghost'} className="w-full justify-start" onClick={() => setActiveView('forecasting')}>
                    <LineChart className="mr-2 h-4 w-4" />
                    Forecasting
                </Button>
            </nav>
        </div>
    );
};

export default Sidebar;
