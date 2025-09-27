from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from src.models.user import db

class Budget(db.Model):
    __tablename__ = 'budgets'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, default=1)
    name = db.Column(db.String(200), nullable=False)
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    total_amount = db.Column(db.Float, nullable=False)
    split_method = db.Column(db.String(20), nullable=False)  # 'equal', 'percentage', 'fixed'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationship with budget items
    items = db.relationship('BudgetItem', backref='budget', lazy=True, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Budget {self.name}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'name': self.name,
            'start_date': self.start_date.isoformat() if self.start_date else None,
            'end_date': self.end_date.isoformat() if self.end_date else None,
            'total_amount': self.total_amount,
            'split_method': self.split_method,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'items': [item.to_dict() for item in self.items]
        }
    
    def calculate_variance(self):
        """Calculate the variance between expected and actual spending."""
        total_expected = sum(item.expected_amount for item in self.items)
        total_actual = sum(sum(t.amount for t in item.transactions) for item in self.items)
        variance = total_actual - total_expected
        variance_percentage = (variance / total_expected * 100) if total_expected > 0 else 0
        
        return {
            'total_expected': total_expected,
            'total_actual': total_actual,
            'variance': variance,
            'variance_percentage': variance_percentage
        }

class BudgetItem(db.Model):
    __tablename__ = 'budget_items'
    
    id = db.Column(db.Integer, primary_key=True)
    budget_id = db.Column(db.Integer, db.ForeignKey('budgets.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    expected_amount = db.Column(db.Float, nullable=True, default=0.0)
    percentage = db.Column(db.Float, nullable=True)  # Used for percentage split method
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    transactions = db.relationship('Transaction', back_populates='budget_item', lazy='dynamic')
    
    def __repr__(self):
        return f'<BudgetItem {self.name}>'
    
    def to_dict(self):
        actual = sum(t.amount for t in self.transactions)
        return {
            'id': self.id,
            'budget_id': self.budget_id,
            'name': self.name,
            'expected_amount': self.expected_amount,
            'actual_amount': actual,
            'percentage': self.percentage,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    def get_variance(self):
        """Calculate variance for this specific item."""
        actual = sum(t.amount for t in self.transactions)
        variance = actual - self.expected_amount
        variance_percentage = (variance / self.expected_amount * 100) if self.expected_amount > 0 else 0
        return {
            'variance': variance,
            'variance_percentage': variance_percentage
        }

