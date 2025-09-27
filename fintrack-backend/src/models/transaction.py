from .user import db
from datetime import datetime

class Transaction(db.Model):
    __tablename__ = 'transactions'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    budget_item_id = db.Column(db.Integer, db.ForeignKey('budget_items.id'), nullable=True)
    date = db.Column(db.Date, nullable=False, default=datetime.utcnow)
    description = db.Column(db.String(255), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    budget_item = db.relationship('BudgetItem', back_populates='transactions')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'budget_item_id': self.budget_item_id,
            'date': self.date.isoformat(),
            'description': self.description,
            'amount': self.amount,
            'created_at': self.created_at.isoformat()
        }
