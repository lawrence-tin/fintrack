import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { Edit, Save, X, TrendingUp, TrendingDown, Plus, Trash2, Download } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog"

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF7C7C', '#8DD1E1', '#D084D0']

const BudgetDashboard = ({ budget, onBudgetUpdated, translations, token }) => {
  const [loading, setLoading] = useState(false)
  const [summary, setSummary] = useState(null)
  const [showAddItemDialog, setShowAddItemDialog] = useState(false)
  const [newItemName, setNewItemName] = useState('')
  const [newItemExpectedAmount, setNewItemExpectedAmount] = useState('')
  const [editingItemDetails, setEditingItemDetails] = useState(false)
  const [editedItemDetails, setEditedItemDetails] = useState({})

  useEffect(() => {
    if (budget) {
      // Initialize editedItemDetails with current item details and actual amounts
      const initialEditedItemDetails = {}
      budget.items.forEach(item => {
        initialEditedItemDetails[item.id] = {
          name: item.name,
          expected_amount: item.expected_amount.toString(),
          actual_amount: item.actual_amount.toString(), // Include actual_amount
          percentage: item.percentage ? item.percentage.toString() : ''
        }
      })
      setEditedItemDetails(initialEditedItemDetails)

      // Calculate summary
      calculateSummary()
    }
  }, [budget])

  const calculateSummary = () => {
    if (!budget) return

    const totalExpected = budget.items.reduce((sum, item) => sum + item.expected_amount, 0)
    const totalActual = budget.items.reduce((sum, item) => sum + item.actual_amount, 0)
    const variance = totalActual - totalExpected
    const variancePercentage = totalExpected > 0 ? (variance / totalExpected) * 100 : 0

    setSummary({
      totalExpected,
      totalActual,
      variance,
      variancePercentage
    })
  }

  const handleUpdateItems = async () => {
    setLoading(true)
    try {
      
      if (!token) {
        toast.error(translations.loginRequired || 'Please login first')
        setLoading(false)
        return
      }

      const itemDetailUpdates = []
      const expenseUpdates = []

      for (const itemId in editedItemDetails) {
        const originalItem = budget.items.find(item => item.id === parseInt(itemId))
        const edited = editedItemDetails[itemId]

        let itemDetailsChanged = false
        const currentItemDetailsUpdate = {}

        // Check for name change
        if (edited.name !== originalItem.name) {
          if (!edited.name.trim()) {
            toast.error(translations.itemNameRequired || `Item name for ${originalItem.name} cannot be empty.`) 
            setLoading(false)
            return
          }
          currentItemDetailsUpdate.name = edited.name
          itemDetailsChanged = true
        }

        // Check for expected_amount change
        if (parseFloat(edited.expected_amount) !== originalItem.expected_amount) {
          if (parseFloat(edited.expected_amount) < 0 || isNaN(parseFloat(edited.expected_amount))) {
            toast.error(translations.validAmountRequired || `Please enter a valid expected amount for ${originalItem.name}.`)
            setLoading(false)
            return
          }
          currentItemDetailsUpdate.expected_amount = parseFloat(edited.expected_amount)
          itemDetailsChanged = true
        }

        // Check for percentage change (only if split_method is percentage)
        if (budget.split_method === 'percentage' && parseFloat(edited.percentage) !== originalItem.percentage) {
          if (parseFloat(edited.percentage) < 0 || parseFloat(edited.percentage) > 100 || isNaN(parseFloat(edited.percentage))) {
            toast.error(translations.validPercentage || `Please enter a valid percentage (0-100) for ${originalItem.name}.`)
            setLoading(false)
            return
          }
          currentItemDetailsUpdate.percentage = parseFloat(edited.percentage)
          itemDetailsChanged = true
        }

        // Check for actual_amount change
        if (parseFloat(edited.actual_amount) !== originalItem.actual_amount) {
          if (parseFloat(edited.actual_amount) < 0 || isNaN(parseFloat(edited.actual_amount))) {
            toast.error(translations.validAmountRequired || `Please enter a valid actual amount for ${originalItem.name}.`)
            setLoading(false)
            return
          }
          expenseUpdates.push({
            item_id: parseInt(itemId),
            actual_amount: parseFloat(edited.actual_amount)
          })
        }

        if (itemDetailsChanged) {
          itemDetailUpdates.push({
            itemId: parseInt(itemId),
            data: currentItemDetailsUpdate
          })
        }
      }

      if (itemDetailUpdates.length === 0 && expenseUpdates.length === 0) {
        toast.info(translations.noChanges || 'No changes to save.')
        setEditingItemDetails(false)
        setLoading(false)
        return
      }

      const promises = []

      // Send item detail updates
      if (itemDetailUpdates.length > 0) {
        promises.push(Promise.all(itemDetailUpdates.map(async (update) => {
          const response = await fetch(`/api/budget/item/${update.itemId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(update.data)
          })
          return response.json()
        })))
      }

      // Send expense updates
      if (expenseUpdates.length > 0) {
        promises.push(fetch(`/api/budget/${budget.id}/update`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ expenses: expenseUpdates })
        }).then(res => res.json()))
      }

      const results = await Promise.all(promises)
      const allSuccessful = results.flat().every(res => !res.error)

      if (allSuccessful) {
        toast.success(translations.itemDetailsUpdated || 'Items updated successfully!')
        onBudgetUpdated(budget) // Trigger re-fetch of the budget
        setEditingItemDetails(false)
      } else {
        toast.error(translations.updateError || 'Failed to update some items.')
      }

    } catch (error) {
      console.error('Error updating items:', error)
      toast.error(translations.networkError || 'Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR'
    }).format(amount)
  }

  const handleAddItem = async () => {

  }

  const handleExport = async () => {
    if (!budget) {
        toast.error('No budget selected to export.');
        return;
    }
    if (!token) {
        toast.error('Authentication token not found.');
        return;
    }

    try {
        const response = await fetch(`/api/budget/${budget.id}/export/csv`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error('Failed to export budget.');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `budget_${budget.name}_export.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        toast.success('Budget exported successfully.');

    } catch (error) {
        console.error('Error exporting budget:', error);
        toast.error('Failed to export budget.');
    }
  };

  const handleExportPdf = async () => {
    if (!budget) {
        toast.error('No budget selected to export.');
        return;
    }
    if (!token) {
        toast.error('Authentication token not found.');
        return;
    }

    try {
        const response = await fetch(`/api/budget/${budget.id}/export/pdf`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error('Failed to export budget.');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `budget_${budget.name}_export.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        toast.success('Budget exported successfully.');

    } catch (error) {
        console.error('Error exporting budget:', error);
        toast.error('Failed to export budget.');
    }
  };

  const handleExportExcel = async () => {
    if (!budget) {
        toast.error('No budget selected to export.');
        return;
    }
    if (!token) {
        toast.error('Authentication token not found.');
        return;
    }

    try {
        const response = await fetch(`/api/budget/${budget.id}/export/excel`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error('Failed to export budget.');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `budget_${budget.name}_export.xlsx`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        toast.success('Budget exported successfully.');

    } catch (error) {
        console.error('Error exporting budget:', error);
        toast.error('Failed to export budget.');
    }
  };

  const getPieChartData = () => {
    if (!budget) return []
    
    return budget.items.map((item, index) => ({
      name: item.name,
      value: item.expected_amount,
      actual: item.actual_amount,
      color: COLORS[index % COLORS.length]
    }))
  }

  const getVarianceData = () => {
    if (!budget) return []
    
    return budget.items.map(item => ({
      name: item.name,
      expected: item.expected_amount,
      actual: item.actual_amount,
      variance: item.actual_amount - item.expected_amount
    }))
  }

  if (!budget) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardContent className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">{translations.noBudget || 'No budget found. Create a budget to get started.'}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Budget Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            {budget.name}
            <div className="flex items-center space-x-2">
            </div>
          </CardTitle>
          <CardDescription>
            {new Date(budget.start_date).toLocaleDateString()} - {new Date(budget.end_date).toLocaleDateString()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {summary && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <div>
                      <p className="text-sm text-muted-foreground">{translations.totalBudget || 'Total Budget'}</p>
                      <p className="text-lg font-semibold">{formatCurrency(budget.total_amount)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <div>
                      <p className="text-sm text-muted-foreground">{translations.totalSpent || 'Total Spent'}</p>
                      <p className="text-lg font-semibold">{formatCurrency(summary.totalActual)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    {summary.variance >= 0 ? (
                      <TrendingUp className="h-5 w-5 text-red-500" />
                    ) : (
                      <TrendingDown className="h-5 w-5 text-green-500" />
                    )}
                    <div>
                      <p className="text-sm text-muted-foreground">{translations.variance || 'Variance'}</p>
                      <p className={`text-lg font-semibold ${summary.variance >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                        {formatCurrency(Math.abs(summary.variance))} {summary.variance >= 0 ? 'over' : 'under'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <div className={`h-5 w-5 rounded-full ${summary.variancePercentage >= 0 ? 'bg-red-500' : 'bg-green-500'}`} />
                    <div>
                      <p className="text-sm text-muted-foreground">{translations.variancePercent || 'Variance %'}</p>
                      <p className={`text-lg font-semibold ${summary.variancePercentage >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                        {Math.abs(summary.variancePercentage).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Budget Items Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-2xl font-bold">{translations.budgetItems || 'Budget Items'}</CardTitle>
          <div className="flex items-center space-x-2">
            {!editingItemDetails ? (
              <Button variant="outline" size="sm" onClick={() => setEditingItemDetails(true)}>
                <Edit className="h-4 w-4 mr-2" />
                {translations.editItems || 'Edit Items'}
              </Button>
            ) : (
              <div className="flex space-x-2">
                <Button onClick={handleUpdateItems} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? (translations.saving || 'Saving...') : (translations.save || 'Save')}
                </Button>
                <Button variant="outline" onClick={() => {
                  setEditingItemDetails(false)
                  // Reset editedItemDetails to original values
                  const initialEditedItemDetails = {}
                  budget.items.forEach(item => {
                    initialEditedItemDetails[item.id] = {
                      name: item.name,
                      expected_amount: item.expected_amount.toString(),
                      percentage: item.percentage ? item.percentage.toString() : ''
                    }
                  })
                  setEditedItemDetails(initialEditedItemDetails)
                }}>
                  <X className="h-4 w-4 mr-2" />
                  {translations.cancel || 'Cancel'}
                </Button>
              </div>
            )}
            <Dialog open={showAddItemDialog} onOpenChange={setShowAddItemDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  {translations.addItem || 'Add Item'}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>{translations.addNewItem || 'Add New Budget Item'}</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="itemName" className="text-right">
                      {translations.itemName || 'Item Name'}
                    </Label>
                    <Input
                      id="itemName"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="expectedAmount" className="text-right">
                      {translations.expectedAmount || 'Expected Amount'}
                    </Label>
                    <Input
                      id="expectedAmount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={newItemExpectedAmount}
                      onChange={(e) => setNewItemExpectedAmount(e.target.value)}
                      className="col-span-3"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleAddItem} disabled={loading}>
                    {loading ? (translations.adding || 'Adding...') : (translations.add || 'Add')}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  {translations.export || 'Export'}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={handleExport}>{translations.exportToCsv || 'Export to CSV'}</DropdownMenuItem>
                <DropdownMenuItem onSelect={handleExportPdf}>{translations.exportToPdf || 'Export to PDF'}</DropdownMenuItem>
                <DropdownMenuItem onSelect={handleExportExcel}>{translations.exportToExcel || 'Export to Excel'}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">{translations.itemName || 'Item'}</th>
                  <th className="text-right p-2">{translations.expected || 'Expected'}</th>
                  <th className="text-right p-2">{translations.actual || 'Actual'}</th>
                  <th className="text-right p-2">{translations.variance || 'Variance'}</th>
                  {budget.split_method === 'percentage' && (
                    <th className="text-right p-2">{translations.percentage || 'Percentage'}</th>
                  )}
                  <th className="text-right p-2">{translations.actions || 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {budget.items.map((item) => {
                  const variance = item.actual_amount - item.expected_amount
                  const variancePercentage = item.expected_amount > 0 ? (variance / item.expected_amount) * 100 : 0
                  
                  return (
                    <tr key={item.id} className="border-b">
                      <td className="p-2 font-medium">
                        {editingItemDetails ? (
                          <Input
                            value={editedItemDetails[item.id]?.name || ''}
                            onChange={(e) => setEditedItemDetails(prev => ({
                              ...prev,
                              [item.id]: { ...prev[item.id], name: e.target.value }
                            }))}
                            className="w-32"
                          />
                        ) : (
                          item.name
                        )}
                      </td>
                      <td className="text-right p-2">
                        {editingItemDetails ? (
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editedItemDetails[item.id]?.expected_amount || ''}
                            onChange={(e) => setEditedItemDetails(prev => ({
                              ...prev,
                              [item.id]: { ...prev[item.id], expected_amount: e.target.value }
                            }))}
                            className="w-24 text-right"
                          />
                        ) : (
                          formatCurrency(item.expected_amount)
                        )}
                      </td>
                      <td className="text-right p-2">
                        {editingItemDetails ? (
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editedItemDetails[item.id]?.actual_amount || ''}
                            onChange={(e) => setEditedItemDetails(prev => ({
                              ...prev,
                              [item.id]: { ...prev[item.id], actual_amount: e.target.value }
                            }))}
                            className="w-24 text-right"
                          />
                        ) : (
                          formatCurrency(item.actual_amount)
                        )}
                      </td>
                      <td className={`text-right p-2 ${variance >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                        {formatCurrency(Math.abs(variance))} {variance >= 0 ? '↑' : '↓'}
                        <br />
                        <span className="text-xs">
                          ({Math.abs(variancePercentage).toFixed(1)}%)
                        </span>
                      </td>
                      {budget.split_method === 'percentage' && (
                        <td className="text-right p-2">
                          {editingItemDetails ? (
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              max="100"
                              value={editedItemDetails[item.id]?.percentage || ''}
                              onChange={(e) => setEditedItemDetails(prev => ({
                                ...prev,
                                [item.id]: { ...prev[item.id], percentage: e.target.value }
                              }))}
                              className="w-20 text-right"
                            />
                          ) : (
                            `${item.percentage}%`
                          )}
                        </td>
                      )}
                      <td className="text-right p-2">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="icon" className="h-8 w-8" disabled={loading || editingItemDetails}> {/* Disable delete when loading or editing item details */}
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{translations.confirmDeletion || 'Are you absolutely sure?'}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {translations.deleteItemWarning || 'This action cannot be undone. This will permanently delete your budget item.'}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{translations.cancel || 'Cancel'}</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleRemoveItem(item.id)} disabled={loading}>
                                {loading ? (translations.deleting || 'Deleting...') : (translations.delete || 'Delete')}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget Allocation Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>{translations.budgetAllocation || 'Budget Allocation'}</CardTitle>
            <CardDescription>{translations.expectedSpending || 'Expected spending by category'}</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={getPieChartData()}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${formatCurrency(value)}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {getPieChartData().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Expected vs Actual Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>{translations.expectedVsActual || 'Expected vs Actual'}</CardTitle>
            <CardDescription>{translations.spendingComparison || 'Compare your planned vs actual spending'}</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={getVarianceData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(value) => `R${value}`} />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Legend />
                <Bar dataKey="expected" fill="#8884d8" name={translations.expected || 'Expected'} />
                <Bar dataKey="actual" fill="#82ca9d" name={translations.actual || 'Actual'} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default BudgetDashboard

