import { useState, useEffect } from 'react'

const translations = {
  en: {
    // App Title
    appTitle: 'FinTrack SA',
    appSubtitle: 'Personal Budget Management for South Africans',
    
    // Navigation
    home: 'Home',
    dashboard: 'Dashboard',
    settings: 'Settings',
    
    // Authentication
    login: 'Login',
    logout: 'Logout',
    loginRequired: 'Please login first',
    
    // Budget Form
    createBudget: 'Create Budget',
    createBudgetDesc: 'Set up your monthly budget with up to 10 expense items',
    budgetName: 'Budget Name',
    budgetNamePlaceholder: 'e.g., September 2025 Budget',
    totalAmount: 'Total Amount (ZAR)',
    startDate: 'Start Date',
    endDate: 'End Date',
    splitMethod: 'Split Method',
    equalSplit: 'Equal Split',
    percentageSplit: 'Percentage Split',
    fixedSplit: 'Fixed Amount',
    budgetItems: 'Budget Items',
    addItem: 'Add Item',
    itemName: 'Item Name',
    itemNamePlaceholder: 'e.g., Groceries, Rent',
    percentage: 'Percentage (%)',
    amount: 'Amount (ZAR)',
    calculatedAmount: 'Calculated Amount',
    
    // Validation Messages
    nameRequired: 'Name is required',
    startDateRequired: 'Start date is required',
    endDateRequired: 'End date is required',
    totalAmountRequired: 'Valid total amount is required',
    endDateAfterStart: 'End date must be after start date',
    validPercentage: 'Valid percentage (1-100) is required',
    validAmount: 'Valid amount is required',
    percentageTotal: 'Percentages must total 100%',
    fixedTotal: 'Fixed amounts must equal total budget amount',
    maxItemsError: 'Maximum 10 items allowed',
    
    // Dashboard
    noBudget: 'No budget found. Create a budget to get started.',
    editExpenses: 'Edit Expenses',
    save: 'Save',
    cancel: 'Cancel',
    saving: 'Saving...',
    creating: 'Creating...',
    totalBudget: 'Total Budget',
    totalSpent: 'Total Spent',
    variance: 'Variance',
    variancePercent: 'Variance %',
    expected: 'Expected',
    actual: 'Actual',
    budgetAllocation: 'Budget Allocation',
    expectedSpending: 'Expected spending by category',
    expectedVsActual: 'Expected vs Actual',
    spendingComparison: 'Compare your planned vs actual spending',
    
    // Success/Error Messages
    budgetCreated: 'Budget created successfully!',
    expensesUpdated: 'Expenses updated successfully!',
    createError: 'Failed to create budget',
    updateError: 'Failed to update expenses',
    networkError: 'Network error. Please try again.',
    
    // Footer
    disclaimer: 'This application is for budgeting purposes only and does not constitute financial advice.',
    
    // General
    loading: 'Loading...',
    error: 'Error',
    success: 'Success'
  },
  
  af: {
    // App Title
    appTitle: 'FinTrack SA',
    appSubtitle: 'Persoonlike Begrotingsbestuur vir Suid-Afrikaners',
    
    // Navigation
    home: 'Tuis',
    dashboard: 'Dashboard',
    settings: 'Instellings',
    
    // Authentication
    login: 'Meld aan',
    logout: 'Meld af',
    loginRequired: 'Meld asseblief eers aan',
    
    // Budget Form
    createBudget: 'Skep Begroting',
    createBudgetDesc: 'Stel jou maandelikse begroting op met tot 10 uitgawe items',
    budgetName: 'Begrotingsnaam',
    budgetNamePlaceholder: 'bv., September 2025 Begroting',
    totalAmount: 'Totale Bedrag (ZAR)',
    startDate: 'Begindatum',
    endDate: 'Einddatum',
    splitMethod: 'Verdelingsmetode',
    equalSplit: 'Gelyke Verdeling',
    percentageSplit: 'Persentasie Verdeling',
    fixedSplit: 'Vaste Bedrag',
    budgetItems: 'Begroting Items',
    addItem: 'Voeg Item By',
    itemName: 'Item Naam',
    itemNamePlaceholder: 'bv., Kruidenierswares, Huur',
    percentage: 'Persentasie (%)',
    amount: 'Bedrag (ZAR)',
    calculatedAmount: 'Berekende Bedrag',
    
    // Validation Messages
    nameRequired: 'Naam is vereis',
    startDateRequired: 'Begindatum is vereis',
    endDateRequired: 'Einddatum is vereis',
    totalAmountRequired: 'Geldige totale bedrag is vereis',
    endDateAfterStart: 'Einddatum moet na begindatum wees',
    validPercentage: 'Geldige persentasie (1-100) is vereis',
    validAmount: 'Geldige bedrag is vereis',
    percentageTotal: 'Persentasies moet 100% totaal',
    fixedTotal: 'Vaste bedrae moet gelyk wees aan totale begrotingsbedrag',
    maxItemsError: 'Maksimum 10 items toegelaat',
    
    // Dashboard
    noBudget: 'Geen begroting gevind nie. Skep \'n begroting om te begin.',
    editExpenses: 'Wysig Uitgawes',
    save: 'Stoor',
    cancel: 'Kanselleer',
    saving: 'Stoor...',
    creating: 'Skep...',
    totalBudget: 'Totale Begroting',
    totalSpent: 'Totaal Bestee',
    variance: 'Verskil',
    variancePercent: 'Verskil %',
    expected: 'Verwag',
    actual: 'Werklik',
    budgetAllocation: 'Begroting Toekenning',
    expectedSpending: 'Verwagte besteding per kategorie',
    expectedVsActual: 'Verwag vs Werklik',
    spendingComparison: 'Vergelyk jou beplande vs werklike besteding',
    
    // Success/Error Messages
    budgetCreated: 'Begroting suksesvol geskep!',
    expensesUpdated: 'Uitgawes suksesvol opgedateer!',
    createError: 'Kon nie begroting skep nie',
    updateError: 'Kon nie uitgawes opdateer nie',
    networkError: 'Netwerkfout. Probeer asseblief weer.',
    
    // Footer
    disclaimer: 'Hierdie toepassing is slegs vir begrotingsdoeleindes en konstitueer nie finansiële advies nie.',
    
    // General
    loading: 'Laai...',
    error: 'Fout',
    success: 'Sukses'
  },
  
  zu: {
    // App Title
    appTitle: 'FinTrack SA',
    appSubtitle: 'Ukuphatha Isabelomali Somuntu Siqu Kwabase-Ningizimu Afrika',
    
    // Navigation
    home: 'Ikhaya',
    dashboard: 'I-Dashboard',
    settings: 'Izilungiselelo',
    
    // Authentication
    login: 'Ngena',
    logout: 'Phuma',
    loginRequired: 'Sicela ungene kuqala',
    
    // Budget Form
    createBudget: 'Dala Isabelomali',
    createBudgetDesc: 'Setha isabelomali sakho senyanga ngezinto ezingafika ku-10',
    budgetName: 'Igama Lesabelomali',
    budgetNamePlaceholder: 'isb., Isabelomali sika-September 2025',
    totalAmount: 'Inani Eliphelele (ZAR)',
    startDate: 'Usuku Lokuqala',
    endDate: 'Usuku Lokugcina',
    splitMethod: 'Indlela Yokwehlukanisa',
    equalSplit: 'Ukwehlukanisa Okulinganayo',
    percentageSplit: 'Ukwehlukanisa Ngamaphesenti',
    fixedSplit: 'Inani Eliqinile',
    budgetItems: 'Izinto Zesabelomali',
    addItem: 'Engeza Into',
    itemName: 'Igama Lento',
    itemNamePlaceholder: 'isb., Ukudla, Irenti',
    percentage: 'Iphesenti (%)',
    amount: 'Inani (ZAR)',
    calculatedAmount: 'Inani Elibalwe',
    
    // Validation Messages
    nameRequired: 'Igama liyadingeka',
    startDateRequired: 'Usuku lokuqala luyadingeka',
    endDateRequired: 'Usuku lokugcina luyadingeka',
    totalAmountRequired: 'Inani eliphelele elivumelekile liyadingeka',
    endDateAfterStart: 'Usuku lokugcina kumele lube ngemva kosuku lokuqala',
    validPercentage: 'Iphesenti elivumelekile (1-100) liyadingeka',
    validAmount: 'Inani elivumelekile liyadingeka',
    percentageTotal: 'Amaphesenti kumele afike ku-100%',
    fixedTotal: 'Amanani aqinile kumele alingane nenani lesabelomali eliphelele',
    maxItemsError: 'Izinto ezingu-10 kuphela ezivunyelwe',
    
    // Dashboard
    noBudget: 'Asikho isabelomali esitholiwe. Dala isabelomali ukuze uqale.',
    editExpenses: 'Hlela Izindleko',
    save: 'Gcina',
    cancel: 'Khansela',
    saving: 'Kuyagcinwa...',
    creating: 'Kuyadalwa...',
    totalBudget: 'Isabelomali Esiphelele',
    totalSpent: 'Konke Okusetshenziwe',
    variance: 'Umehluko',
    variancePercent: 'Umehluko %',
    expected: 'Okulindelwe',
    actual: 'Okwangempela',
    budgetAllocation: 'Ukwabelwa Kwesabelomali',
    expectedSpending: 'Ukusetshenziswa okulindelwe ngokwezigaba',
    expectedVsActual: 'Okulindelwe vs Okwangempela',
    spendingComparison: 'Qhathanisa ukusetshenziswa kwakho okuhleliwe vs okwangempela',
    
    // Success/Error Messages
    budgetCreated: 'Isabelomali sidalwe ngempumelelo!',
    expensesUpdated: 'Izindleko zibuyekezwe ngempumelelo!',
    createError: 'Kwehluleka ukudala isabelomali',
    updateError: 'Kwehluleka ukubuyekeza izindleko',
    networkError: 'Iphutha lenethiwekhi. Sicela uzame futhi.',
    
    // Footer
    disclaimer: 'Lolu hlelo lusetshenziselwa izinhloso zesabelomali kuphela futhi alukho iseluleko sezezimali.',
    
    // General
    loading: 'Kuyalayishwa...',
    error: 'Iphutha',
    success: 'Impumelelo'
  }
}

const useTranslations = () => {
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [translationsData, setTranslationsData] = useState({}); // To hold the reactive translations

  useEffect(() => {
    // Load saved language preference
    const savedLanguage = localStorage.getItem('fintrack_language');
    if (savedLanguage && translations[savedLanguage]) {
      setCurrentLanguage(savedLanguage);
    }
  }, []);

  useEffect(() => {
    // Update the reactive translationsData when currentLanguage changes
    setTranslationsData(translations[currentLanguage] || translations.en);
  }, [currentLanguage]); // Depend on currentLanguage

  const changeLanguage = (languageCode) => {
    if (translations[languageCode]) {
      setCurrentLanguage(languageCode);
      localStorage.setItem('fintrack_language', languageCode);
    }
  };

  return {
    currentLanguage,
    changeLanguage,
    translations: translationsData // Return the reactive translationsData
  };
};

export default useTranslations

