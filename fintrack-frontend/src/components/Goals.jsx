import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { toast } from 'sonner';
import { Plus, Edit, Trash2 } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const Goals = ({ translations }) => {
    const { token } = useAuth();
    const [goals, setGoals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showGoalForm, setShowGoalForm] = useState(false);
    const [editingGoal, setEditingGoal] = useState(null);
    const [newGoalData, setNewGoalData] = useState({
        name: '',
        target_amount: '',
        current_amount: '',
        target_date: '',
    });

    const fetchGoals = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const response = await fetch('/api/goals', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });
            if (response.ok) {
                const data = await response.json();
                setGoals(data);
            } else {
                toast.error(translations.fetchGoalsError || 'Failed to fetch goals.');
            }
        } catch (error) {
            console.error('Error fetching goals:', error);
            toast.error(translations.networkError || 'Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGoals();
    }, [token]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setNewGoalData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmitGoal = async () => {
        if (!token) {
            toast.error(translations.loginRequired || 'Please login first');
            return;
        }

        setLoading(true);
        const method = editingGoal ? 'PUT' : 'POST';
        const url = editingGoal ? `/api/goals/${editingGoal.id}` : '/api/goals';

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(newGoalData),
            });

            if (response.ok) {
                toast.success(editingGoal ? (translations.goalUpdated || 'Goal updated successfully!') : (translations.goalCreated || 'Goal created successfully!'));
                setShowGoalForm(false);
                setEditingGoal(null);
                setNewGoalData({
                    name: '',
                    target_amount: '',
                    current_amount: '',
                    target_date: '',
                });
                fetchGoals(); // Re-fetch goals to update the list
            } else {
                const errorData = await response.json();
                toast.error(errorData.error || (translations.goalActionFailed || 'Failed to perform goal action.'));
            }
        } catch (error) {
            console.error('Error submitting goal:', error);
            toast.error(translations.networkError || 'Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleEditGoal = (goal) => {
        setEditingGoal(goal);
        setNewGoalData({
            name: goal.name,
            target_amount: goal.target_amount,
            current_amount: goal.current_amount,
            target_date: goal.target_date ? goal.target_date.split('T')[0] : '', // Format date for input
        });
        setShowGoalForm(true);
    };

    const handleDeleteGoal = async (goalId) => {
        if (!token) {
            toast.error(translations.loginRequired || 'Please login first');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`/api/goals/${goalId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                toast.success(translations.goalDeleted || 'Goal deleted successfully!');
                fetchGoals(); // Re-fetch goals to update the list
            } else {
                const errorData = await response.json();
                toast.error(errorData.error || (translations.goalDeletionFailed || 'Failed to delete goal.'));
            }
        } catch (error) {
            console.error('Error deleting goal:', error);
            toast.error(translations.networkError || 'Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const calculateProgress = (current, target) => {
        if (target === 0) return 0;
        return Math.round((current / target) * 100);
    };

    if (loading) {
        return <p>{translations.loadingGoals || 'Loading goals...'}</p>;
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">{translations.yourGoals || 'Your Goals'}</h2>
                <Dialog open={showGoalForm} onOpenChange={setShowGoalForm}>
                    <DialogTrigger asChild>
                        <Button onClick={() => { setEditingGoal(null); setNewGoalData({ name: '', target_amount: '', current_amount: '', target_date: '' }); }}>
                            <Plus className="mr-2 h-4 w-4" />
                            {translations.addGoal || 'Add New Goal'}
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingGoal ? (translations.editGoal || 'Edit Goal') : (translations.addGoal || 'Add New Goal')}</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="name" className="text-right">{translations.goalName || 'Goal Name'}</Label>
                                <Input id="name" name="name" value={newGoalData.name} onChange={handleInputChange} className="col-span-3" />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="target_amount" className="text-right">{translations.targetAmount || 'Target Amount'}</Label>
                                <Input id="target_amount" name="target_amount" type="number" value={newGoalData.target_amount} onChange={handleInputChange} className="col-span-3" />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="current_amount" className="text-right">{translations.currentAmount || 'Current Amount'}</Label>
                                <Input id="current_amount" name="current_amount" type="number" value={newGoalData.current_amount} onChange={handleInputChange} className="col-span-3" />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="target_date" className="text-right">{translations.targetDate || 'Target Date'}</Label>
                                <Input id="target_date" name="target_date" type="date" value={newGoalData.target_date} onChange={handleInputChange} className="col-span-3" />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleSubmitGoal} disabled={loading}>
                                {loading ? (translations.saving || 'Saving...') : (translations.save || 'Save')}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {goals.length === 0 ? (
                    <p>{translations.noGoals || 'No goals set yet. Add your first goal!'}</p>
                ) : (
                    goals.map(goal => (
                        <Card key={goal.id}>
                            <CardHeader>
                                <CardTitle>{goal.name}</CardTitle>
                                <CardDescription>{translations.target || 'Target'}: {goal.target_amount}</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <p>{translations.current || 'Current'}: {goal.current_amount}</p>
                                <p>{translations.progress || 'Progress'}: {calculateProgress(goal.current_amount, goal.target_amount)}%</p>
                                {goal.target_date && <p>{translations.targetDate || 'Target Date'}: {new Date(goal.target_date).toLocaleDateString()}</p>}
                                <div className="flex space-x-2 mt-4">
                                    <Button variant="outline" size="sm" onClick={() => handleEditGoal(goal)}>
                                        <Edit className="mr-2 h-4 w-4" />
                                        {translations.edit || 'Edit'}
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive" size="sm">
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                {translations.delete || 'Delete'}
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>{translations.confirmDeletion || 'Are you absolutely sure?'}</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    {translations.deleteGoalWarning || 'This action cannot be undone. This will permanently delete your goal.'}
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>{translations.cancel || 'Cancel'}</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDeleteGoal(goal.id)}>{translations.delete || 'Delete'}</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
};

export default Goals;
