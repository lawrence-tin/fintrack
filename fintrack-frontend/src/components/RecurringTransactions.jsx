import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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

const RecurringTransactions = ({ translations }) => {
    const { token } = useAuth();
    const [recurringTransactions, setRecurringTransactions] = useState([]);
    const [budgetItems, setBudgetItems] = useState([]);
    const [loading, setLoading] = useState(true);

    // State for Create/Edit Dialog
    const [showForm, setShowForm] = useState(false);
    const [editingRT, setEditingRT] = useState(null);
    const [formData, setFormData] = useState({
        description: '',
        amount: '',
        frequency: 'monthly',
        start_date: '',
        end_date: '',
        budget_item_id: 'null',
    });

    const fetchData = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const [rtRes, budgetsRes] = await Promise.all([
                fetch('/api/recurring-transactions', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/budgets', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);

            if (rtRes.ok) {
                const rtData = await rtRes.json();
                setRecurringTransactions(rtData);
            } else {
                toast.error(translations.fetchRTError || 'Failed to fetch recurring transactions.');
            }

            if (budgetsRes.ok) {
                const budgetsData = await budgetsRes.json();
                const allItems = budgetsData.flatMap(budget => budget.items);
                setBudgetItems(allItems);
            } else {
                toast.error(translations.fetchBudgetsError || 'Failed to fetch budget items.');
            }

        } catch (error) {
            toast.error(translations.networkError || 'Network error.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [token]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectChange = (name, value) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async () => {
        const url = editingRT ? `/api/recurring-transactions/${editingRT.id}` : '/api/recurring-transactions';
        const method = editingRT ? 'PUT' : 'POST';

        const payload = {
            ...formData,
            amount: parseFloat(formData.amount),
            budget_item_id: formData.budget_item_id === 'null' ? null : parseInt(formData.budget_item_id, 10),
        };

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(payload),
            });

            if (response.ok) {
                toast.success(editingRT ? (translations.rtUpdated || 'Recurring transaction updated!') : (translations.rtCreated || 'Recurring transaction created!'));
                setShowForm(false);
                fetchData();
            } else {
                const errorData = await response.json();
                toast.error(errorData.error || 'Failed to save recurring transaction.');
            }
        } catch (error) {
            toast.error(translations.networkError || 'Network error.');
        }
    };

    const handleEditClick = (rt) => {
        setEditingRT(rt);
        setFormData({
            description: rt.description,
            amount: rt.amount,
            frequency: rt.frequency,
            start_date: rt.start_date,
            end_date: rt.end_date || '',
            budget_item_id: rt.budget_item_id?.toString() || 'null',
        });
        setShowForm(true);
    };

    const handleDeleteRT = async (rtId) => {
        try {
            const response = await fetch(`/api/recurring-transactions/${rtId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
            });
            if (response.ok) {
                toast.success(translations.rtDeleted || 'Recurring transaction deleted!');
                fetchData();
            } else {
                toast.error(translations.rtDeletionFailed || 'Failed to delete recurring transaction.');
            }
        } catch (error) {
            toast.error(translations.networkError || 'Network error.');
        }
    };

    const getBudgetItemName = (id) => {
        const item = budgetItems.find(bi => bi.id === id);
        return item ? item.name : translations.uncategorized || 'Uncategorized';
    };

    const formatCurrency = (amount) => new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(amount);

    if (loading && recurringTransactions.length === 0) {
        return <p>{translations.loadingRT || 'Loading recurring transactions...'}</p>;
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{translations.recurringTransactions || 'Recurring Transactions'}</CardTitle>
                <Dialog open={showForm} onOpenChange={setShowForm}>
                    <DialogTrigger asChild>
                        <Button onClick={() => { setEditingRT(null); setFormData({ description: '', amount: '', frequency: 'monthly', start_date: '', end_date: '', budget_item_id: 'null' }); }}>
                            <Plus className="mr-2 h-4 w-4" />
                            {translations.addRT || 'Add Recurring Transaction'}
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingRT ? (translations.editRT || 'Edit Recurring Transaction') : (translations.addRT || 'Add Recurring Transaction')}</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <Input name="description" placeholder={translations.description || 'Description'} value={formData.description} onChange={handleInputChange} />
                            <Input name="amount" type="number" placeholder={translations.amount || 'Amount'} value={formData.amount} onChange={handleInputChange} />
                            <Select name="frequency" value={formData.frequency} onValueChange={(value) => handleSelectChange('frequency', value)}>
                                <SelectTrigger>
                                    <SelectValue placeholder={translations.selectFrequency || "Select frequency..."} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="daily">{translations.daily || 'Daily'}</SelectItem>
                                    <SelectItem value="weekly">{translations.weekly || 'Weekly'}</SelectItem>
                                    <SelectItem value="monthly">{translations.monthly || 'Monthly'}</SelectItem>
                                    <SelectItem value="yearly">{translations.yearly || 'Yearly'}</SelectItem>
                                </SelectContent>
                            </Select>
                            <Input name="start_date" type="date" value={formData.start_date} onChange={handleInputChange} />
                            <Input name="end_date" type="date" placeholder={translations.optionalEndDate || 'Optional End Date'} value={formData.end_date} onChange={handleInputChange} />
                            <Select name="budget_item_id" value={formData.budget_item_id} onValueChange={(value) => handleSelectChange('budget_item_id', value)}>
                                <SelectTrigger>
                                    <SelectValue placeholder={translations.selectCategory || "Select a category..."} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="null">{translations.uncategorized || 'Uncategorized'}</SelectItem>
                                    {budgetItems.map(item => (
                                        <SelectItem key={item.id} value={item.id.toString()}>{item.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleSubmit}>{translations.save || 'Save'}</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <p>{translations.loading || 'Loading...'}</p>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{translations.description || 'Description'}</TableHead>
                                <TableHead>{translations.amount || 'Amount'}</TableHead>
                                <TableHead>{translations.frequency || 'Frequency'}</TableHead>
                                <TableHead>{translations.startDate || 'Start Date'}</TableHead>
                                <TableHead>{translations.endDate || 'End Date'}</TableHead>
                                <TableHead>{translations.category || 'Category'}</TableHead>
                                <TableHead className="text-right">{translations.actions || 'Actions'}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recurringTransactions.length > 0 ? (
                                recurringTransactions.map(rt => (
                                    <TableRow key={rt.id}>
                                        <TableCell>{rt.description}</TableCell>
                                        <TableCell>{formatCurrency(rt.amount)}</TableCell>
                                        <TableCell>{rt.frequency}</TableCell>
                                        <TableCell>{new Date(rt.start_date).toLocaleDateString()}</TableCell>
                                        <TableCell>{rt.end_date ? new Date(rt.end_date).toLocaleDateString() : '-'}</TableCell>
                                        <TableCell>{getBudgetItemName(rt.budget_item_id)}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end space-x-2">
                                                <Button variant="ghost" size="icon" onClick={() => handleEditClick(rt)}><Edit className="h-4 w-4" /></Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600"><Trash2 className="h-4 w-4" /></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>{translations.confirmDeletion || 'Are you sure?'}</AlertDialogTitle>
                                                            <AlertDialogDescription>{translations.deleteRTWarning || 'This will permanently delete this recurring transaction.'}</AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>{translations.cancel || 'Cancel'}</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteRT(rt.id)}>{translations.delete || 'Delete'}</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan="7" className="text-center">
                                        {translations.noRT || 'No recurring transactions found.'}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
};

export default RecurringTransactions;
