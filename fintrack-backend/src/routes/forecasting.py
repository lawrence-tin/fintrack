from flask import Blueprint, jsonify, request
from src.models.user import db
from src.models.budget import Budget, BudgetItem
from src.routes.auth import token_required
from datetime import datetime, timedelta

forecasting_bp = Blueprint('forecasting', __name__)

@forecasting_bp.route('/forecast', methods=['GET'])
@token_required
def get_financial_forecast(user_id):
    try:
        # For a basic forecast, let's consider the last 30 days of spending
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=30)

        # Get all budget items for the user within the last 30 days
        # This assumes budget items have actual_amount updated regularly
        recent_budget_items = BudgetItem.query \
            .join(Budget) \
            .filter(Budget.user_id == user_id) \
            .filter(BudgetItem.updated_at >= start_date) \
            .filter(BudgetItem.updated_at <= end_date) \
            .all()

        total_spending_last_30_days = sum(item.actual_amount for item in recent_budget_items)
        average_daily_spending = total_spending_last_30_days / 30 if total_spending_last_30_days > 0 else 0

        # For simplicity, let's assume current balance is 0 and project forward
        # In a real app, you'd fetch the user's current balance and income
        current_balance = 0 # Placeholder
        projected_income_daily = 0 # Placeholder

        forecast_days = 90 # Forecast for the next 90 days
        forecast_data = []
        for i in range(1, forecast_days + 1):
            projected_balance = current_balance + (projected_income_daily - average_daily_spending) * i
            forecast_data.append({
                'day': i,
                'date': (end_date + timedelta(days=i)).strftime('%Y-%m-%d'),
                'projected_balance': round(projected_balance, 2)
            })

        return jsonify({
            'average_daily_spending': round(average_daily_spending, 2),
            'forecast': forecast_data
        })

    except Exception as e:
        print(f"Error generating forecast: {e}")
        return jsonify({'error': 'Failed to generate financial forecast', 'details': str(e)}), 500
