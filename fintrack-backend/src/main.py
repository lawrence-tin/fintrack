import os
import sys
# DON'T CHANGE THIS !!!
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from flask import Flask, send_from_directory
from flask_cors import CORS
from apscheduler.schedulers.background import BackgroundScheduler
from src.models.user import db, User
from src.routes.user import user_bp
from src.routes.budget import budget_bp
from src.routes.auth import auth_bp
from src.routes.goal import goal_bp
from src.routes.notification import notification_bp
from src.routes.forecasting import forecasting_bp
from src.routes.transactions import transactions_bp
from src.routes.recurring_transactions import recurring_transactions_bp

app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), 'static'))
app.config['SECRET_KEY'] = 'fintrack-sa-secret-key-2025'

# Enable CORS for all routes
CORS(app, origins="*", allow_headers=["Content-Type", "Authorization"])

# Register blueprints
app.register_blueprint(user_bp, url_prefix='/api')
app.register_blueprint(budget_bp, url_prefix='/api')
app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(goal_bp, url_prefix='/api')
app.register_blueprint(notification_bp, url_prefix='/api')
app.register_blueprint(forecasting_bp, url_prefix='/api')
app.register_blueprint(transactions_bp, url_prefix='/api')
app.register_blueprint(recurring_transactions_bp, url_prefix='/api')

scheduler = BackgroundScheduler()

def check_budget_status():
    with app.app_context():
        users = User.query.all()
        for user in users:
            # Get the most recent budget for the user
            budget = Budget.query.filter_by(user_id=user.id).order_by(Budget.created_at.desc()).first()

            if budget:
                total_expected = sum(item.expected_amount for item in budget.items)
                total_actual = sum(sum(t.amount for t in item.transactions) for item in budget.items)

                if total_expected > 0:
                    percentage_spent = (total_actual / total_expected) * 100

                    if percentage_spent >= 100:
                        message = f"Alert: Your budget '{budget.name}' is overspent! You have spent {total_actual:.2f} out of {total_expected:.2f}."
                        notification_type = "alert"
                    elif percentage_spent >= 80:
                        message = f"Warning: You are nearing your budget limit for '{budget.name}'. You have spent {percentage_spent:.1f}% of your budget."
                        notification_type = "warning"
                    else:
                        continue # No notification needed

                    # Create notification
                    new_notification = Notification(
                        user_id=user.id,
                        message=message,
                        type=notification_type
                    )
                    db.session.add(new_notification)
                    db.session.commit()
                    print(f"Notification created for user {user.username}: {message}")
            else:
                print(f"No budget found for user {user.username}")

scheduler.add_job(func=check_budget_status, trigger="interval", seconds=10)

# Database configuration
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{os.path.join(os.path.dirname(__file__), 'database', 'app.db')}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db.init_app(app)

# Import all models to ensure they are registered
from src.models.budget import Budget, BudgetItem
from src.models.goal import Goal
from src.models.notification import Notification

with app.app_context():
    db.create_all()

@app.route('/test-backend')
def test_backend():
    return "Backend is reachable!", 200

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    if path.startswith('api/'):
        return "API route not handled by blueprint", 404

    static_folder_path = app.static_folder
    if static_folder_path is None:
            return "Static folder not configured", 404

    if path != "" and os.path.exists(os.path.join(static_folder_path, path)):
        return send_from_directory(static_folder_path, path)
    else:
        index_path = os.path.join(static_folder_path, 'index.html')
        if os.path.exists(index_path):
            return send_from_directory(static_folder_path, 'index.html')
        else:
            return "index.html not found", 404


if __name__ == '__main__':
    scheduler.start()
    app.run(host='0.0.0.0', port=5001, debug=True)
    # Shut down the scheduler when the app exits
    import atexit
    atexit.register(lambda: scheduler.shutdown())
