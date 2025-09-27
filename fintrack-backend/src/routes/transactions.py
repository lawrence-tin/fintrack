from flask import Blueprint, jsonify, request
from src.models.user import db
from src.models.transaction import Transaction
from src.routes.auth import token_required
import csv
import io
import logging
from datetime import datetime

transactions_bp = Blueprint('transactions', __name__)

@transactions_bp.route('/transactions', methods=['GET'])
@token_required
def get_transactions(user_id):
    transactions = Transaction.query.filter_by(user_id=user_id).order_by(Transaction.date.desc()).all()
    return jsonify([t.to_dict() for t in transactions])

@transactions_bp.route('/transactions/<int:transaction_id>', methods=['PUT'])
@token_required
def update_transaction(user_id, transaction_id):
    transaction = Transaction.query.filter_by(id=transaction_id, user_id=user_id).first_or_404()
    data = request.get_json()

    if 'budget_item_id' not in data:
        return jsonify({'error': 'budget_item_id is required'}), 400

    transaction.budget_item_id = data['budget_item_id']
    db.session.commit()

    return jsonify(transaction.to_dict())

@transactions_bp.route('/transactions/import', methods=['POST'])
@token_required
def import_transactions(user_id):
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400

    if file and file.filename.endswith('.csv'):
        stream = io.StringIO(file.stream.read().decode("UTF8"), newline=None)
        csv_reader = csv.reader(stream)
        
        try:
            # Skip header row
            next(csv_reader, None)  
            
            new_transactions = []
            for i, row in enumerate(csv_reader):
                try:
                    # Skip empty rows or rows without a date
                    if not row or not row[0].strip():
                        continue

                    if len(row) < 3:
                        logging.warning(f"Skipping malformed row {i+2}: {row}")
                        continue
                    
                    date_str, description, amount_str = row[0], row[1], row[2]
                    
                    transaction = Transaction(
                        user_id=user_id,
                        date=datetime.strptime(date_str.strip(), '%Y-%m-%d').date(),
                        description=description.strip(),
                        amount=float(amount_str.strip()),
                        budget_item_id=None # Uncategorized for now
                    )
                    new_transactions.append(transaction)
                
                except (ValueError, IndexError) as row_error:
                    logging.error(f"Error processing row {i+2}: {row}. Error: {row_error}")
                    error_message = f"Failed to process row {i+2}. Ensure format is Date,Description,Amount and date is YYYY-MM-DD."
                    return jsonify({'error': error_message}), 400

            if not new_transactions:
                return jsonify({'error': 'No valid transactions found in the file. Please check the file content and format.'}), 400

            db.session.add_all(new_transactions)
            db.session.commit()
            
            return jsonify({'message': f'{len(new_transactions)} transactions imported successfully'}), 201

        except Exception as e:
            db.session.rollback()
            logging.error(f"General CSV import error: {e}")
            return jsonify({'error': f'An unexpected error occurred: {str(e)}'}), 500
    else:
        return jsonify({'error': 'Invalid file type. Please upload a CSV.'}), 400
