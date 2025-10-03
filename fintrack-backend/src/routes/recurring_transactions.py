from flask import Blueprint, jsonify, request
from src.models.user import db
from src.models.recurring_transaction import RecurringTransaction
from src.routes.auth import token_required
from datetime import datetime

recurring_transactions_bp = Blueprint('recurring_transactions', __name__)

@recurring_transactions_bp.route('/recurring-transactions', methods=['POST'])
@token_required
def create_recurring_transaction(user_id):
    data = request.get_json()
    description = data.get('description')
    amount = data.get('amount')
    frequency = data.get('frequency')
    start_date_str = data.get('start_date')
    end_date_str = data.get('end_date')
    budget_item_id = data.get('budget_item_id')

    if not all([description, amount, frequency, start_date_str]):
        return jsonify({'error': 'Description, amount, frequency, and start date are required'}), 400

    try:
        start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date() if end_date_str else None
    except ValueError:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400

    new_recurring_transaction = RecurringTransaction(
        user_id=user_id,
        description=description,
        amount=amount,
        frequency=frequency,
        start_date=start_date,
        end_date=end_date,
        budget_item_id=budget_item_id
    )

    db.session.add(new_recurring_transaction)
    db.session.commit()

    return jsonify(new_recurring_transaction.to_dict()), 201

@recurring_transactions_bp.route('/recurring-transactions', methods=['GET'])
@token_required
def get_recurring_transactions(user_id):
    recurring_transactions = RecurringTransaction.query.filter_by(user_id=user_id).all()
    return jsonify([rt.to_dict() for rt in recurring_transactions])

@recurring_transactions_bp.route('/recurring-transactions/<int:rt_id>', methods=['GET'])
@token_required
def get_recurring_transaction(user_id, rt_id):
    recurring_transaction = RecurringTransaction.query.filter_by(id=rt_id, user_id=user_id).first_or_404()
    return jsonify(recurring_transaction.to_dict())

@recurring_transactions_bp.route('/recurring-transactions/<int:rt_id>', methods=['PUT'])
@token_required
def update_recurring_transaction(user_id, rt_id):
    recurring_transaction = RecurringTransaction.query.filter_by(id=rt_id, user_id=user_id).first_or_404()
    data = request.get_json()

    recurring_transaction.description = data.get('description', recurring_transaction.description)
    recurring_transaction.amount = data.get('amount', recurring_transaction.amount)
    recurring_transaction.frequency = data.get('frequency', recurring_transaction.frequency)
    recurring_transaction.budget_item_id = data.get('budget_item_id', recurring_transaction.budget_item_id)

    start_date_str = data.get('start_date')
    if start_date_str:
        try:
            recurring_transaction.start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'error': 'Invalid start_date format. Use YYYY-MM-DD'}), 400

    end_date_str = data.get('end_date')
    if end_date_str:
        try:
            recurring_transaction.end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'error': 'Invalid end_date format. Use YYYY-MM-DD'}), 400
    elif end_date_str is not None: # Allow setting end_date to null
        recurring_transaction.end_date = None

    db.session.commit()
    return jsonify(recurring_transaction.to_dict())

@recurring_transactions_bp.route('/recurring-transactions/<int:rt_id>', methods=['DELETE'])
@token_required
def delete_recurring_transaction(user_id, rt_id):
    recurring_transaction = RecurringTransaction.query.filter_by(id=rt_id, user_id=user_id).first_or_404()
    db.session.delete(recurring_transaction)
    db.session.commit()
    return '', 204
