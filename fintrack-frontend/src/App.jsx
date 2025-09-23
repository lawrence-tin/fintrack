import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Toaster } from '@/components/ui/sonner'
import { Home, BarChart3, Settings, LogOut } from 'lucide-react'
import BudgetForm from './components/BudgetForm'
import BudgetDashboard from './components/BudgetDashboard'
import LanguageSelector from './components/LanguageSelector'
import useTranslations from './hooks/useTranslations'
import { toast } from 'sonner'
import './App.css'

function App() {
  const { currentLanguage, changeLanguage, translations } = useTranslations()
  const [currentBudget, setCurrentBudget] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('home')

  useEffect(() => {
    // Check for existing token and authenticate
    const token = localStorage.getItem('fintrack_token')
    if (token) {
      setIsAuthenticated(true)
      fetchCurrentBudget()
    } else {
      // Get demo token for MVP
      getDemoToken()
    }
  }, [])

  const getDemoToken = async () => {
    try {
      const response = await fetch('/api/auth/demo-token')
      const result = await response.json()
      
      if (response.ok) {
        localStorage.setItem('fintrack_token', result.access_token)
        setIsAuthenticated(true)
        fetchCurrentBudget()
      } else {
        toast.error(translations.loginRequired)
      }
    } catch (error) {
      console.error('Error getting demo token:', error)
      toast.error(translations.networkError)
    } finally {
      setLoading(false)
    }
  }

  const fetchCurrentBudget = async () => {
    try {
      const token = localStorage.getItem('fintrack_token')
      const response = await fetch('/api/budgets', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      const result = await response.json()
      
      if (response.ok && result.length > 0) {
        setCurrentBudget(result[0]) // Get the most recent budget
        setActiveTab('dashboard')
      }
    } catch (error) {
      console.error('Error fetching budget:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleBudgetCreated = (budget) => {
    setCurrentBudget(budget)
    setActiveTab('dashboard')
    toast.success(translations.budgetCreated)
  }

  const handleBudgetUpdated = (budget) => {
    setCurrentBudget(budget)
    toast.success(translations.expensesUpdated)
  }

  const handleLogout = () => {
    localStorage.removeItem('fintrack_token')
    setIsAuthenticated(false)
    setCurrentBudget(null)
    setActiveTab('home')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">{translations.loading}</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-primary">{translations.appTitle}</CardTitle>
            <CardDescription>{translations.appSubtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={getDemoToken} className="w-full">
              {translations.login}
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster />
      
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-primary">{translations.appTitle}</h1>
              <p className="text-sm text-muted-foreground">{translations.appSubtitle}</p>
            </div>
            <div className="flex items-center space-x-4">
              <LanguageSelector 
                currentLanguage={currentLanguage} 
                onLanguageChange={changeLanguage} 
              />
              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                {translations.logout}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="home" className="flex items-center space-x-2">
              <Home className="h-4 w-4" />
              <span>{translations.home}</span>
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>{translations.dashboard}</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center space-x-2">
              <Settings className="h-4 w-4" />
              <span>{translations.settings}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="home" className="mt-8">
            <BudgetForm 
              onBudgetCreated={handleBudgetCreated}
              translations={translations}
            />
          </TabsContent>

          <TabsContent value="dashboard" className="mt-8">
            <BudgetDashboard 
              budget={currentBudget}
              onBudgetUpdated={handleBudgetUpdated}
              translations={translations}
            />
          </TabsContent>

          <TabsContent value="settings" className="mt-8">
            <Card className="w-full max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle>{translations.settings}</CardTitle>
                <CardDescription>
                  Manage your application preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Language / Taal / Ulimi</label>
                  <LanguageSelector 
                    currentLanguage={currentLanguage} 
                    onLanguageChange={changeLanguage} 
                  />
                </div>
                
                <div className="pt-6 border-t">
                  <p className="text-sm text-muted-foreground">
                    {translations.disclaimer}
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

export default App
