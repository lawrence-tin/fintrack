import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Progress } from '@/components/ui/progress'; // Import Progress component
import { toast } from 'sonner';
import { Plus, Edit, Trash2, History, DollarSign } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
    DialogDescription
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

    // State for Create/Edit Goal Dialog
    const [showGoalForm, setShowGoalForm] = useState(false);
    const [editingGoal, setEditingGoal] = useState(null);
    const [goalFormData, setGoalFormData] = useState({
        name: '',
        target_amount: '',
        target_date: '',
    });

    // State for Contribution Dialog
    const [showContributeDialog, setShowContributeDialog] = useState(false);
    const [contributionAmount, setContributionAmount] = useState('');
    const [currentGoal, setCurrentGoal] = useState(null);

    // State for History Dialog
    const [showHistoryDialog, setShowHistoryDialog] = useState(false);
    const [history, setHistory] = useState([]);

    const fetchGoals = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const response = await fetch('/api/goals', {
                headers: { 'Authorization': `Bearer ${token}` },
            });
            if (response.ok) {
                const data = await response.json();
                setGoals(data);
            } else {
                toast.error(translations.fetchGoalsError || 'Failed to fetch goals.');
            }
        } catch (error) {
            toast.error(translations.networkError || 'Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGoals();
    }, [token]);

    const handleFormInputChange = (e) => {
        const { name, value } = e.target;
        setGoalFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmitGoal = async () => {
        const url = editingGoal ? `/api/goals/${editingGoal.id}` : '/api/goals';
        const method = editingGoal ? 'PUT' : 'POST';
        
        // When creating, we can set an initial amount.
        const body = editingGoal ? goalFormData : { ...goalFormData, current_amount: 0 };

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(body),
            });

            if (response.ok) {
                toast.success(editingGoal ? (translations.goalUpdated || 'Goal updated!') : (translations.goalCreated || 'Goal created!'));
                setShowGoalForm(false);
                fetchGoals();
            } else {
                const errorData = await response.json();
                toast.error(errorData.error || 'Failed to save goal.');
            }
        } catch (error) {
            toast.error(translations.networkError || 'Network error.');
        }
    };

    const handleEditClick = (goal) => {
        setEditingGoal(goal);
        setGoalFormData({
            name: goal.name,
            target_amount: goal.target_amount,
            target_date: goal.target_date ? goal.target_date.split('T')[0] : '',
        });
        setShowGoalForm(true);
    };
    
    const handleAddNewClick = () => {
        setEditingGoal(null);
        setGoalFormData({ name: '', target_amount: '', target_date: '' });
        setShowGoalForm(true);
    };

    const handleDeleteGoal = async (goalId) => {
        try {
            const response = await fetch(`/api/goals/${goalId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
            });
            if (response.ok) {
                toast.success(translations.goalDeleted || 'Goal deleted!');
                fetchGoals();
            } else {
                toast.error(translations.goalDeletionFailed || 'Failed to delete goal.');
            }
        } catch (error) {
            toast.error(translations.networkError || 'Network error.');
        }
    };

    const handleContributeClick = (goal) => {
        setCurrentGoal(goal);
        setContributionAmount('');
        setShowContributeDialog(true);
    };

    const handleContributionSubmit = async () => {
        if (!contributionAmount || parseFloat(contributionAmount) <= 0) {
            toast.error(translations.invalidAmount || 'Please enter a valid amount.');
            return;
        }
        try {
            const response = await fetch(`/api/goals/${currentGoal.id}/contribute`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ amount: parseFloat(contributionAmount) }),
            });
            if (response.ok) {
                toast.success(translations.contributionAdded || 'Contribution added!');
                setShowContributeDialog(false);
                fetchGoals();
            } else {
                toast.error(translations.contributionFailed || 'Failed to add contribution.');
            }
        } catch (error) {
            toast.error(translations.networkError || 'Network error.');
        }
    };

    const handleHistoryClick = async (goal) => {
        setCurrentGoal(goal);
        setShowHistoryDialog(true);
        try {
            const response = await fetch(`/api/goals/${goal.id}/contributions`, {
                headers: { 'Authorization': `Bearer ${token}` },
            });
            if (response.ok) {
                const data = await response.json();
                setHistory(data);
            } else {
                toast.error(translations.fetchHistoryError || 'Failed to fetch history.');
            }
        } catch (error) {
            toast.error(translations.networkError || 'Network error.');
        }
    };

    const calculateProgress = (current, target) => {
        if (target <= 0) return 0;
        return Math.min(Math.round((current / target) * 100), 100);
    };

    const formatCurrency = (amount) => new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(amount);

    if (loading && goals.length === 0) {
        return <p>{translations.loadingGoals || 'Loading goals...'}</p>;
    }

    return (
        <div className="space-y-6">
            {/* --- DIALOGS --- */}
            {/* Create/Edit Goal Dialog */}
            <Dialog open={showGoalForm} onOpenChange={setShowGoalForm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingGoal ? (translations.editGoal || 'Edit Goal') : (translations.addGoal || 'Add New Goal')}</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Input name="name" placeholder={translations.goalName || 'Goal Name'} value={goalFormData.name} onChange={handleFormInputChange} />
                        <Input name="target_amount" type="number" placeholder={translations.targetAmount || 'Target Amount'} value={goalFormData.target_amount} onChange={handleFormInputChange} />
                        <Input name="target_date" type="date" value={goalFormData.target_date} onChange={handleFormInputChange} />
                    </div>
                    <DialogFooter>
                        <Button onClick={handleSubmitGoal}>{translations.save || 'Save'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Contribute Dialog */}
            <Dialog open={showContributeDialog} onOpenChange={setShowContributeDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{translations.addContribution || 'Add Contribution'} to {currentGoal?.name}</DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                        <Label htmlFor="contribution_amount">{translations.amount || 'Amount'}</Label>
                        <Input id="contribution_amount" type="number" value={contributionAmount} onChange={(e) => setContributionAmount(e.target.value)} />
                    </div>
                    <DialogFooter>
                        <Button onClick={handleContributionSubmit}>{translations.add || 'Add'}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* History Dialog */}
            <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{translations.contributionHistory || 'Contribution History'} for {currentGoal?.name}</DialogTitle>
                    </DialogHeader>
                    <div className="py-4 max-h-96 overflow-y-auto">
                        {history.length > 0 ? (
                            <ul className="space-y-2">
                                {history.map(c => (
                                    <li key={c.id} className="flex justify-between items-center p-2 bg-muted rounded-md">
                                        <span>{formatCurrency(c.amount)}</span>
                                        <span className="text-sm text-muted-foreground">{new Date(c.date).toLocaleDateString()}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : <p>{translations.noHistory || 'No contributions yet.'}</p>}
                    </div>
                </DialogContent>
            </Dialog>

            {/* --- MAIN CONTENT --- */}
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">{translations.yourGoals || 'Your Goals'}</h2>
                <Button onClick={handleAddNewClick}>
                    <Plus className="mr-2 h-4 w-4" />
                    {translations.addGoal || 'Add New Goal'}
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {goals.length === 0 && !loading ? (
                    <p>{translations.noGoals || 'No goals set yet. Add your first goal!'}</p>
                ) : (
                    goals.map(goal => {
                        const progress = calculateProgress(goal.current_amount, goal.target_amount);
                        return (
                            <Card key={goal.id}>
                                <CardHeader>
                                    <CardTitle className="flex justify-between items-center">{goal.name} <span className="text-sm font-medium text-muted-foreground">{progress}%</span></CardTitle>
                                    <Progress value={progress} className="mt-2" />
                                </CardHeader>
                                <CardContent>
                                    <div className="flex justify-between text-sm mb-4">
                                        <span>{formatCurrency(goal.current_amount)}</span>
                                        <span className="text-muted-foreground">{translations.target || 'Target'}: {formatCurrency(goal.target_amount)}</span>
                                    </div>
                                    {goal.target_date && <p className="text-sm text-muted-foreground">{translations.targetDate || 'Target Date'}: {new Date(goal.target_date).toLocaleDateString()}</p>}
                                    
                                    <div className="flex space-x-2 mt-4">
                                        <Button variant="outline" size="sm" onClick={() => handleContributeClick(goal)}>
                                            <DollarSign className="mr-2 h-4 w-4" />{translations.contribute || 'Contribute'}
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => handleHistoryClick(goal)}>
                                            <History className="mr-2 h-4 w-4" />{translations.history || 'History'}
                                        </Button>
                                        <div className="flex-grow" />
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditClick(goal)}><Edit className="h-4 w-4" /></Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600"><Trash2 className="h-4 w-4" /></Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>{translations.confirmDeletion || 'Are you sure?'}</AlertDialogTitle>
                                                    <AlertDialogDescription>{translations.deleteGoalWarning || 'This will permanently delete your goal and all its contributions.'}</AlertDialogDescription>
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
                        )
                    })
                )}
            </div>
        </div>
    );
};

export default Goals;
