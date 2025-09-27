import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Upload } from 'lucide-react';

const Transactions = ({ translations }) => {
    const { token } = useAuth();
    const [transactions, setTransactions] = useState([]);
    const [budgetItems, setBudgetItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const fileInputRef = useRef(null);

    const fetchData = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const [transRes, budgetsRes] = await Promise.all([
                fetch('/api/transactions', { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch('/api/budgets', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);

            if (transRes.ok) {
                const transData = await transRes.json();
                setTransactions(transData);
            } else {
                toast.error(translations.fetchTransactionsError || 'Failed to fetch transactions.');
            }

            if (budgetsRes.ok) {
                const budgetsData = await budgetsRes.json();
                // Flatten all budget items from all budgets into one array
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

    const handleFileImport = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await fetch('/api/transactions/import', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData,
            });

            const data = await response.json();
            if (response.ok) {
                toast.success(data.message || 'Import successful!');
                fetchData(); // Refresh both transactions and budget data
            } else {
                toast.error(data.error || 'Import failed.');
            }
        } catch (error) {
            toast.error(translations.networkError || 'Network error.');
        }
        event.target.value = null;
    };

    const handleCategoryChange = async (transactionId, newBudgetItemId) => {
        // The value from the select is a string, convert 'null' to actual null
        const finalBudgetItemId = newBudgetItemId === 'null' ? null : parseInt(newBudgetItemId, 10);

        try {
            const response = await fetch(`/api/transactions/${transactionId}`, {
                method: 'PUT',
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ budget_item_id: finalBudgetItemId })
            });

            if (response.ok) {
                toast.success(translations.categoryUpdated || 'Category updated!');
                // Update local state for immediate feedback
                setTransactions(prev => prev.map(t => 
                    t.id === transactionId ? { ...t, budget_item_id: finalBudgetItemId } : t
                ));
            } else {
                toast.error(translations.categoryUpdateFailed || 'Failed to update category.');
            }
        } catch (error) {
            toast.error(translations.networkError || 'Network error.');
        }
    };

    const handleImportClick = () => {
        fileInputRef.current.click();
    };
    
    const formatCurrency = (amount) => new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(amount);

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{translations.transactions || 'Transactions'}</CardTitle>
                <div>
                    <input type="file" ref={fileInputRef} onChange={handleFileImport} className="hidden" accept=".csv" />
                    <Button onClick={handleImportClick}>
                        <Upload className="mr-2 h-4 w-4" />
                        {translations.importCSV || 'Import CSV'}
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <p>{translations.loading || 'Loading...'}</p>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{translations.date || 'Date'}</TableHead>
                                <TableHead>{translations.description || 'Description'}</TableHead>
                                <TableHead>{translations.category || 'Category'}</TableHead>
                                <TableHead className="text-right">{translations.amount || 'Amount'}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transactions.length > 0 ? (
                                transactions.map(t => (
                                    <TableRow key={t.id}>
                                        <TableCell>{new Date(t.date).toLocaleDateString()}</TableCell>
                                        <TableCell>{t.description}</TableCell>
                                        <TableCell>
                                            <Select 
                                                value={t.budget_item_id?.toString() || 'null'}
                                                onValueChange={(value) => handleCategoryChange(t.id, value)}
                                            >
                                                <SelectTrigger className="w-[180px]">
                                                    <SelectValue placeholder={translations.selectCategory || "Select a category..."} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="null">{translations.uncategorized || 'Uncategorized'}</SelectItem>
                                                    {budgetItems.map(item => (
                                                        <SelectItem key={item.id} value={item.id.toString()}>{item.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell className={`text-right ${t.amount < 0 ? 'text-red-500' : 'text-green-500'}`}>
                                            {formatCurrency(t.amount)}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan="4" className="text-center">
                                        {translations.noTransactions || 'No transactions found.'}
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

export default Transactions;
