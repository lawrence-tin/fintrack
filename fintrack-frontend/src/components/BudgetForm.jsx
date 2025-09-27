import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

const BudgetForm = ({ onBudgetCreated, translations, token }) => {
  const [formData, setFormData] = useState({
    name: '',
    start_date: '',
    end_date: '',
    total_amount: '',
    split_method: 'equal',
    items: [{ name: '', expected_amount: '', percentage: '' }]
  })
  const [loading, setLoading] = useState(false)

  const addItem = () => {
    if (formData.items.length < 10) {
      setFormData(prev => ({
        ...prev,
        items: [...prev.items, { name: '', expected_amount: '', percentage: '' }]
      }))
    } else {
      toast.error(translations.maxItemsError || 'Maximum 10 items allowed')
    }
  }

  const removeItem = (index) => {
    if (formData.items.length > 1) {
      setFormData(prev => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      }))
    }
  }

  const updateItem = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }))
  }

  const validateForm = () => {
    const errors = []
    
    if (!formData.name.trim()) errors.push(translations.nameRequired || 'Budget name is required')
    if (!formData.start_date) errors.push(translations.startDateRequired || 'Start date is required')
    if (!formData.end_date) errors.push(translations.endDateRequired || 'End date is required')
    if (!formData.total_amount || parseFloat(formData.total_amount) <= 0) {
      errors.push(translations.totalAmountRequired || 'Valid total amount is required')
    }
    
    if (new Date(formData.end_date) <= new Date(formData.start_date)) {
      errors.push(translations.endDateAfterStart || 'End date must be after start date')
    }

    formData.items.forEach((item, index) => {
      if (!item.name.trim()) {
        errors.push(`${translations.itemName || 'Item'} ${index + 1}: ${translations.nameRequired || 'Name is required'}`)
      }
      
      if (formData.split_method === 'percentage') {
        if (!item.percentage || parseFloat(item.percentage) <= 0 || parseFloat(item.percentage) > 100) {
          errors.push(`${translations.itemName || 'Item'} ${index + 1}: ${translations.validPercentage || 'Valid percentage (1-100) is required'}`)
        }
      } else if (formData.split_method === 'fixed') {
        if (!item.expected_amount || parseFloat(item.expected_amount) <= 0) {
          errors.push(`${translations.itemName || 'Item'} ${index + 1}: ${translations.validAmount || 'Valid amount is required'}`)
        }
      }
    })

    if (formData.split_method === 'percentage') {
      const totalPercentage = formData.items.reduce((sum, item) => sum + (parseFloat(item.percentage) || 0), 0)
      if (Math.abs(totalPercentage - 100) > 0.01) {
        errors.push(translations.percentageTotal || 'Percentages must total 100%')
      }
    } else if (formData.split_method === 'fixed') {
      const totalFixed = formData.items.reduce((sum, item) => sum + (parseFloat(item.expected_amount) || 0), 0)
      if (Math.abs(totalFixed - parseFloat(formData.total_amount)) > 0.01) {
        errors.push(translations.fixedTotal || 'Fixed amounts must equal total budget amount')
      }
    }

    return errors
  }

  const handleSubmit = async (e) => {
    console.log('handleSubmit triggered');
    e.preventDefault();
    console.log('Default prevented');
    
    const errors = validateForm();
    console.log('Validation errors:', errors);
    if (errors.length > 0) {
      console.log('Validation failed, showing toasts');
      errors.forEach(error => toast.error(error));
      return;
    }

    setLoading(true);
    console.log('Loading set to true');
    
    try {
      if (!token) {
        console.log('Token is missing');
        toast.error(translations.loginRequired || 'Please login first');
        return;
      }
      console.log('Token is present, proceeding with fetch');

      const budgetData = {
        ...formData,
        total_amount: parseFloat(formData.total_amount),
        items: formData.items.map(item => ({
          name: item.name,
          percentage: formData.split_method === 'percentage' ? parseFloat(item.percentage) : null,
          expected_amount: formData.split_method === 'fixed' ? parseFloat(item.expected_amount) : null
        }))
      }

      const response = await fetch("/api/budget/create", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(budgetData)
      })

      const result = await response.json()

      if (response.ok) {
        toast.success(translations.budgetCreated || 'Budget created successfully!')
        onBudgetCreated(result)
        // Reset form
        setFormData({
          name: '',
          start_date: '',
          end_date: '',
          total_amount: '',
          split_method: 'equal',
          items: [{ name: '', expected_amount: '', percentage: '' }]
        })
      } else {
        toast.error(result.error || translations.createError || 'Failed to create budget')
        if (result.details && Array.isArray(result.details)) {
          result.details.forEach(detail => toast.error(detail))
        }
      }
    } catch (error) {
      console.error('Error creating budget:', error)
      toast.error(translations.networkError || 'Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>{translations.createBudget || 'Create Budget'}</CardTitle>
        <CardDescription>
          {translations.createBudgetDesc || 'Set up your monthly budget with up to 10 expense items'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Budget Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">{translations.budgetName || 'Budget Name'}</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder={translations.budgetNamePlaceholder || 'e.g., September 2025 Budget'}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="total_amount">{translations.totalAmount || 'Total Amount (ZAR)'}</Label>
              <Input
                id="total_amount"
                type="number"
                step="0.01"
                min="0"
                value={formData.total_amount}
                onChange={(e) => setFormData(prev => ({ ...prev, total_amount: e.target.value }))}
                placeholder="10000"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date">{translations.startDate || 'Start Date'}</Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_date">{translations.endDate || 'End Date'}</Label>
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="split_method">{translations.splitMethod || 'Split Method'}</Label>
              <Select value={formData.split_method} onValueChange={(value) => setFormData(prev => ({ ...prev, split_method: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="equal">{translations.equalSplit || 'Equal Split'}</SelectItem>
                  <SelectItem value="percentage">{translations.percentageSplit || 'Percentage Split'}</SelectItem>
                  <SelectItem value="fixed">{translations.fixedSplit || 'Fixed Amount'}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Budget Items */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-semibold">{translations.budgetItems || 'Budget Items'}</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addItem}
                disabled={formData.items.length >= 10}
              >
                <Plus className="h-4 w-4 mr-2" />
                {translations.addItem || 'Add Item'}
              </Button>
            </div>

            {formData.items.map((item, index) => (
              <Card key={index} className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div className="space-y-2">
                    <Label>{translations.itemName || 'Item Name'}</Label>
                    <Input
                      value={item.name}
                      onChange={(e) => updateItem(index, 'name', e.target.value)}
                      placeholder={translations.itemNamePlaceholder || 'e.g., Groceries, Rent'}
                      required
                    />
                  </div>

                  {formData.split_method === 'percentage' && (
                    <div className="space-y-2">
                      <Label>{translations.percentage || 'Percentage (%)'}</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={item.percentage}
                        onChange={(e) => updateItem(index, 'percentage', e.target.value)}
                        placeholder="30"
                        required
                      />
                    </div>
                  )}

                  {formData.split_method === 'fixed' && (
                    <div className="space-y-2">
                      <Label>{translations.amount || 'Amount (ZAR)'}</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.expected_amount}
                        onChange={(e) => updateItem(index, 'expected_amount', e.target.value)}
                        placeholder="3000"
                        required
                      />
                    </div>
                  )}

                  {formData.split_method === 'equal' && (
                    <div className="space-y-2">
                      <Label>{translations.calculatedAmount || 'Calculated Amount'}</Label>
                      <Input
                        value={formData.total_amount && formData.items.length > 0 
                          ? `R ${(parseFloat(formData.total_amount) / formData.items.length).toFixed(2)}`
                          : 'R 0.00'
                        }
                        disabled
                      />
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => removeItem(index)}
                    disabled={formData.items.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (translations.creating || 'Creating...') : (translations.createBudget || 'Create Budget')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export default BudgetForm

