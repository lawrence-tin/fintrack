import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Wallet, Target, Bell, LineChart, Download, ArrowRight } from 'lucide-react';
import LanguageSelector from '../components/LanguageSelector';
import useTranslations from '../hooks/useTranslations';

const HomePage = () => {
    const { currentLanguage, changeLanguage, translations } = useTranslations();
    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
            {/* Header with Language Selector */}
            <header className="absolute top-0 right-0 p-4 z-10">
                <LanguageSelector currentLanguage={currentLanguage} onLanguageChange={changeLanguage} />
            </header>

            {/* Hero Section */}
            <section className="relative bg-gradient-to-r from-blue-600 to-purple-700 text-white py-20 md:py-32">
                <div className="container mx-auto px-4 text-center">
                    <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-4">
                        {translations.homeHeroHeadline || "Master Your Money. Achieve Your Dreams."}
                    </h1>
                    <p className="text-lg md:text-xl mb-8 max-w-3xl mx-auto">
                        {translations.homeHeroSubheadline || "FinTrack SA helps you budget smarter, set financial goals, and forecast your future with ease. Take control of your financial health today."}
                    </p>
                    <Link to="/register">
                        <Button size="lg" className="bg-white text-blue-600 hover:bg-gray-100 text-lg px-8 py-4 rounded-full shadow-lg transition-transform transform hover:scale-105">
                            {translations.getStartedFree || "Get Started - It's Free!"} <ArrowRight className="ml-2 h-5 w-5" />
                        </Button>
                    </Link>
                </div>
            </section>

            {/* Feature Highlights Section */}
            <section className="py-16 md:py-24 bg-white dark:bg-gray-800">
                <div className="container mx-auto px-4">
                    <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
                        {translations.homeFeaturesHeadline || "Powerful Features Designed for You"}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                        {/* Feature 1: Smart Budgeting */}
                        <div className="flex flex-col items-center text-center p-6 bg-gray-50 dark:bg-gray-700 rounded-lg shadow-md">
                            <Wallet className="h-12 w-12 text-blue-500 mb-4" />
                            <h3 className="text-xl font-semibold mb-2">{translations.featureSmartBudgetingTitle || "Smart Budgeting"}</h3>
                            <p className="text-gray-700 dark:text-gray-300">
                                {translations.featureSmartBudgetingDesc || "Effortlessly track your income and expenses. Categorize spending to see where your money goes and make informed decisions."}
                            </p>
                        </div>

                        {/* Feature 2: Achieve Your Goals */}
                        <div className="flex flex-col items-center text-center p-6 bg-gray-50 dark:bg-gray-700 rounded-lg shadow-md">
                            <Target className="h-12 w-12 text-green-500 mb-4" />
                            <h3 className="text-xl font-semibold mb-2">{translations.featureAchieveGoalsTitle || "Achieve Your Goals"}</h3>
                            <p className="text-gray-700 dark:text-gray-300">
                                {translations.featureAchieveGoalsDesc || "Set clear financial goals like saving for a down payment or a vacation. FinTrack helps you stay on track with personalized progress updates."}
                            </p>
                        </div>

                        {/* Feature 3: Proactive Alerts */}
                        <div className="flex flex-col items-center text-center p-6 bg-gray-50 dark:bg-gray-700 rounded-lg shadow-md">
                            <Bell className="h-12 w-12 text-yellow-500 mb-4" />
                            <h3 className="text-xl font-semibold mb-2">{translations.featureProactiveAlertsTitle || "Proactive Alerts"}</h3>
                            <p className="text-gray-700 dark:text-gray-300">
                                {translations.featureProactiveAlertsDesc || "Receive intelligent notifications about nearing budget limits, upcoming bills, and unusual spending patterns, so you're always in control."}
                            </p>
                        </div>

                        {/* Feature 4: Future Forecasts */}
                        <div className="flex flex-col items-center text-center p-6 bg-gray-50 dark:bg-gray-700 rounded-lg shadow-md">
                            <LineChart className="h-12 w-12 text-red-500 mb-4" />
                            <h3 className="text-xl font-semibold mb-2">{translations.featureFutureForecastsTitle || "Future Forecasts"}</h3>
                            <p className="text-gray-700 dark:text-gray-300">
                                {translations.featureFutureForecastsDesc || "Visualize your financial future. Based on your spending habits, see projected balances and plan for what's ahead."}
                            </p>
                        </div>

                        {/* Feature 5: Insightful Reports */}
                        <div className="flex flex-col items-center text-center p-6 bg-gray-50 dark:bg-gray-700 rounded-lg shadow-md">
                            <Download className="h-12 w-12 text-purple-500 mb-4" />
                            <h3 className="text-xl font-semibold mb-2">{translations.featureInsightfulReportsTitle || "Insightful Reports"}</h3>
                            <p className="text-gray-700 dark:text-gray-300">
                                {translations.featureInsightfulReportsDesc || "Generate detailed reports in CSV, PDF, or Excel to analyze your financial health and make smarter decisions."}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Call to Action Section */}
            <section className="bg-blue-700 dark:bg-blue-900 text-white py-16 md:py-20 text-center">
                <div className="container mx-auto px-4">
                    <h2 className="text-3xl md:text-4xl font-bold mb-6">
                        {translations.homeCtaHeadline || "Ready to Take Control of Your Finances?"}
                    </h2>
                    <Link to="/register">
                        <Button size="lg" className="bg-white text-blue-700 hover:bg-gray-100 text-lg px-8 py-4 rounded-full shadow-lg transition-transform transform hover:scale-105">
                            {translations.homeCtaButton || "Sign Up Now"} <ArrowRight className="ml-2 h-5 w-5" />
                        </Button>
                    </Link>
                </div>
            </section>

            {/* Footer (Optional) */}
            <footer className="py-8 text-center text-gray-600 dark:text-gray-400">
                <p>&copy; {new Date().getFullYear()} {translations.appTitle || "FinTrack SA"}. {translations.allRightsReserved || "All rights reserved."}</p>
            </footer>
        </div>
    );
};

export default HomePage;
