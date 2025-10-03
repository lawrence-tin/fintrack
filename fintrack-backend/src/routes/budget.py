from flask import Blueprint, jsonify, request, make_response
import io
import csv
from fpdf import FPDF
import openpyxl
from datetime import datetime, date, timedelta
from src.models.user import db
from src.models.budget import Budget, BudgetItem
from src.models.recurring_transaction import RecurringTransaction
from src.routes.auth import token_required

budget_bp = Blueprint('budget', __name__)

def calculate_recurring_amount(recurring_transaction, budget_start, budget_end):
    """
    Calculates the total amount of a recurring transaction within a given budget period.
    """
    total_amount = 0.0
    current_date = recurring_transaction.start_date

    # Ensure current_date starts within or before the budget period
    if current_date < budget_start:
        current_date = budget_start

    while current_date <= budget_end and (recurring_transaction.end_date is None or current_date <= recurring_transaction.end_date):
        # Only count if the transaction date falls within the budget period
        if current_date >= budget_start and current_date <= budget_end:
            total_amount += recurring_transaction.amount

        if recurring_transaction.frequency == 'daily':
            current_date += timedelta(days=1)
        elif recurring_transaction.frequency == 'weekly':
            current_date += timedelta(weeks=1)
        elif recurring_transaction.frequency == 'monthly':
            # Advance to the same day of the next month
            # Handle end of month cases (e.g., Jan 31 -> Feb 28)
            next_month = current_date.month % 12 + 1
            next_year = current_date.year + (current_date.month // 12)
            try:
                current_date = date(next_year, next_month, current_date.day)
            except ValueError:
                # If day is too large for next month (e.g., Jan 31 -> Feb 28)
                current_date = date(next_year, next_month, 1) + timedelta(days=-1) # Last day of next month
                
        elif recurring_transaction.frequency == 'yearly':
            current_date = date(current_date.year + 1, current_date.month, current_date.day)
        else:
            # Unknown frequency, break loop
            break
    return total_amount

def validate_budget_data(data):
    """Validate budget creation data."""
    errors = []
    
    # Required fields
    required_fields = ['name', 'start_date', 'end_date', 'total_amount', 'split_method', 'items']
    for field in required_fields:
        if field not in data:
            errors.append(f"Missing required field: {field}")
    
    if errors:
        return errors
    
    # Validate split method
    if data['split_method'] not in ['equal', 'percentage', 'fixed']:
        errors.append("Split method must be 'equal', 'percentage', or 'fixed'")
    
    # Validate items count
    if not isinstance(data['items'], list) or len(data['items']) == 0 or len(data['items']) > 10:
        errors.append("Must have between 1 and 10 budget items")
    
    # Validate dates
    try:
        start_date = datetime.strptime(data['start_date'], '%Y-%m-%d').date()
        end_date = datetime.strptime(data['end_date'], '%Y-%m-%d').date()
        if end_date <= start_date:
            errors.append("End date must be after start date")
    except ValueError:
        errors.append("Invalid date format. Use YYYY-MM-DD")
    
    # Validate total amount
    try:
        total_amount = float(data['total_amount'])
        if total_amount <= 0:
            errors.append("Total amount must be greater than 0")
    except (ValueError, TypeError):
        errors.append("Invalid total amount")
    
    # Validate items
    for i, item in enumerate(data['items']):
        if 'name' not in item or not item['name'].strip():
            errors.append(f"Item {i+1}: Name is required")
        
        if data.get("split_method") == "fixed":
            if "expected_amount" not in item or item["expected_amount"] is None:
                errors.append(f"Item {i+1}: Expected amount is required for fixed split method")
            else:
                try:
                    expected_amount = float(item["expected_amount"])
                    if expected_amount <= 0:
                        errors.append(f"Item {i+1}: Expected amount must be greater than 0 for fixed split method")
                except (ValueError, TypeError):
                    errors.append(f"Item {i+1}: Invalid expected amount for fixed split method")
        # For percentage and equal split, expected_amount is calculated by backend, so no validation here
        elif data.get("split_method") in ["percentage", "equal"]:
            # Ensure expected_amount is not present or is None, as it will be calculated by the backend
            if "expected_amount" in item and item["expected_amount"] is not None and item["expected_amount"] != 0:
                errors.append(f"Item {i+1}: Expected amount should not be provided for {data.get('split_method')} split method")

    
    # Validate split method consistency
    if data['split_method'] == 'percentage':
        total_percentage = 0
        for i, item in enumerate(data['items']):
            if 'percentage' not in item:
                errors.append(f"Item {i+1}: Percentage is required for percentage split method")
            else:
                try:
                    percentage = float(item['percentage'])
                    if percentage < 0 or percentage > 100:
                        errors.append(f"Item {i+1}: Percentage must be between 0 and 100")
                    total_percentage += percentage
                except (ValueError, TypeError):
                    errors.append(f"Item {i+1}: Invalid percentage")
        
        if abs(total_percentage - 100) > 0.01:
            errors.append("Percentage split must total 100%")
    
    elif data['split_method'] == 'fixed':
        total_fixed = sum(float(item.get('expected_amount', 0)) for item in data['items'])
        if abs(total_fixed - float(data['total_amount'])) > 0.01:
            errors.append("Fixed amounts must equal total budget amount")
    
    return errors



@budget_bp.route('/budget/create', methods=['POST'])
@token_required
def create_budget(user_id):
    """Create a new budget with items."""
    try:
        data = request.json
        print("Received data:", data)
        # Validate input data
        errors = validate_budget_data(data)
        if errors:
            print("Validation errors:", errors)
            return jsonify({'error': 'Validation failed', 'details': errors}), 400
        
        # Parse dates
        try:
            start_date = datetime.strptime(data['start_date'], '%Y-%m-%d').date()
            end_date = datetime.strptime(data['end_date'], '%Y-%m-%d').date()
            print(f"Parsed dates: Start={start_date}, End={end_date}")
        except Exception as e:
            print("Error parsing dates:", e)
            return jsonify({'error': 'Failed to parse dates', 'details': str(e)}), 500
        
        items_data = data['items']
        print("Items data:", items_data)
        
        # Create budget
        try:
            budget = Budget(
                user_id=user_id,
                name=data['name'],
                start_date=start_date,
                end_date=end_date,
                total_amount=float(data['total_amount']),
                split_method=data['split_method']
            )
            db.session.add(budget)
            db.session.flush()  # Get the budget ID
            print("Budget added to session, ID:", budget.id)
        except Exception as e:
            print("Error creating budget object or flushing:", e)
            db.session.rollback()
            return jsonify({'error': 'Failed to create budget object', 'details': str(e)}), 500
        
        # Create budget items
        try:
            for item_data in items_data:
                expected_amount_value = 0.0
                if data["split_method"] == "fixed":
                    expected_amount_value = float(item_data["expected_amount"])
                elif data["split_method"] == "percentage":
                    expected_amount_value = round(float(data["total_amount"]) * float(item_data.get("percentage", 0)) / 100, 2)
                elif data["split_method"] == "equal":
                    expected_amount_value = round(float(data["total_amount"]) / len(items_data), 2)

                item = BudgetItem(
                    budget_id=budget.id,
                    name=item_data["name"],
                    expected_amount=expected_amount_value,
                    percentage=float(item_data.get("percentage", 0)) if item_data.get("percentage") else None
                )
                db.session.add(item)
                print("Added item:", item.name)
        except Exception as e:
            print("Error creating budget items:", e)
            db.session.rollback()
            return jsonify({'error': 'Failed to create budget items', 'details': str(e)}), 500
        
        try:
            db.session.commit()
            print("Database committed successfully.")
        except Exception as e:
            print("Error committing to database:", e)
            db.session.rollback()
            return jsonify({'error': 'Failed to commit budget to database', 'details': str(e)}), 500
        
        # --- NEW LOGIC FOR RECURRING TRANSACTIONS --- 
        print(f"Processing recurring transactions for budget ID: {budget.id}")
        try:
            recurring_transactions = RecurringTransaction.query.filter_by(user_id=user_id).all()
            new_budget_items_from_recurring = []
            print(f"Found {len(recurring_transactions)} recurring transactions for user {user_id}")

            for rt in recurring_transactions:
                print(f"  - Checking recurring transaction: {rt.description} (ID: {rt.id})")
                print(f"    RT Start: {rt.start_date}, RT End: {rt.end_date}, Frequency: {rt.frequency}, Amount: {rt.amount}")
                # Calculate amount for the new budget period
                calculated_amount = calculate_recurring_amount(rt, budget.start_date, budget.end_date)
                print(f"    Calculated amount for budget period ({budget.start_date} to {budget.end_date}): {calculated_amount}")

                if calculated_amount > 0:
                    recurring_budget_item = BudgetItem(
                        budget_id=budget.id,
                        name=f"Recurring: {rt.description}", # Prefix to distinguish
                        expected_amount=calculated_amount,
                        percentage=None # Not applicable for fixed amount from recurring
                    )
                    db.session.add(recurring_budget_item)
                    new_budget_items_from_recurring.append(recurring_budget_item)
                    print(f"    Added recurring budget item: {recurring_budget_item.name} with amount {calculated_amount}")
            
            if new_budget_items_from_recurring:
                db.session.commit() # Commit the new budget items
                print(f"Added {len(new_budget_items_from_recurring)} budget items from recurring transactions.")
            else:
                print("No new budget items generated from recurring transactions.")

        except Exception as e:
            print("Error processing recurring transactions for new budget:", e)
            # This error should not rollback the main budget creation, but log it.
            pass # For now, don't fail budget creation if recurring fails

        return jsonify(budget.to_dict()), 201
    
    except Exception as e:
        print("Unhandled exception in create_budget:", e)
        db.session.rollback()
        return jsonify({'error': 'Failed to create budget (unhandled)', 'details': str(e)}), 500

@budget_bp.route('/budget/<int:budget_id>', methods=['GET'])
@token_required
def get_budget(budget_id, user_id):
    """Get budget details by ID."""
    try:
        budget = Budget.query.filter_by(id=budget_id, user_id=request.current_user['user_id']).first_or_404()
        return jsonify(budget.to_dict())
    except Exception as e:
        return jsonify({'error': 'Failed to retrieve budget', 'details': str(e)}), 500

@budget_bp.route('/budget/<int:budget_id>/update', methods=['PUT'])
@token_required
def update_budget_expenses(budget_id, user_id):
    """Update actual expenses for budget items."""
    try:
        data = request.json
        budget = Budget.query.filter_by(id=budget_id, user_id=request.current_user['user_id']).first_or_404()
        
        if 'expenses' not in data:
            return jsonify({'error': 'Missing expenses data'}), 400
        
        # Update actual amounts for items
        for expense in data['expenses']:
            if 'item_id' not in expense or 'actual_amount' not in expense:
                return jsonify({'error': 'Each expense must have item_id and actual_amount'}), 400
            
            item = BudgetItem.query.filter_by(
                id=expense['item_id'], 
                budget_id=budget_id
            ).first()
            
            if not item:
                return jsonify({'error': f'Budget item {expense["item_id"]} not found'}), 404
            
            try:
                actual_amount = float(expense['actual_amount'])
                if actual_amount < 0:
                    return jsonify({'error': 'Actual amount cannot be negative'}), 400
                item.actual_amount = actual_amount
            except (ValueError, TypeError):
                return jsonify({'error': f'Invalid actual amount for item {expense["item_id"]}'}), 400
        
        budget.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify(budget.to_dict())
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to update expenses', 'details': str(e)}), 500

# NEW: Add a new budget item to an existing budget
@budget_bp.route('/budget/<int:budget_id>/item', methods=['POST'])
@token_required
def add_budget_item(budget_id, user_id):
    try:
        data = request.json
        budget = Budget.query.filter_by(id=budget_id, user_id=request.current_user['user_id']).first_or_404()

        if not data or 'name' not in data or not data['name'].strip():
            return jsonify({'error': 'Item name is required'}), 400
        if 'expected_amount' not in data:
            return jsonify({'error': 'Expected amount is required'}), 400
        
        try:
            expected_amount = float(data['expected_amount'])
            if expected_amount < 0:
                return jsonify({'error': 'Expected amount cannot be negative'}), 400
        except (ValueError, TypeError):
            return jsonify({'error': 'Invalid expected amount'}), 400

        # For simplicity, new items added this way will have a fixed expected_amount
        # and will not trigger a recalculation of other items based on split_method.
        new_item = BudgetItem(
            budget_id=budget.id,
            name=data['name'],
            expected_amount=expected_amount,
            actual_amount=0.0, # New items start with 0 actual amount
            percentage=None # Not applicable for fixed addition
        )
        db.session.add(new_item)
        budget.updated_at = datetime.utcnow() # Update budget's timestamp
        db.session.commit()
        
        return jsonify(new_item.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to add budget item', 'details': str(e)}), 500

# NEW: Delete a budget item
@budget_bp.route('/budget/item/<int:item_id>', methods=['DELETE'])
@token_required
def delete_budget_item(item_id, user_id):
    try:
        item = BudgetItem.query.get_or_404(item_id)
        budget = Budget.query.filter_by(id=item.budget_id, user_id=request.current_user['user_id']).first_or_404()
        
        db.session.delete(item)
        
        # Update the parent budget's timestamp
        budget = Budget.query.get(budget_id)
        if budget:
            budget.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({'message': 'Budget item deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to delete budget item', 'details': str(e)}), 500

# NEW: Update a budget item's details (name, expected_amount, percentage)
@budget_bp.route('/budget/item/<int:item_id>', methods=['PUT'])
@token_required
def update_budget_item(item_id, user_id):
    try:
        data = request.json
        item = BudgetItem.query.get_or_404(item_id)
        budget = Budget.query.filter_by(id=item.budget_id, user_id=request.current_user['user_id']).first_or_404()

        if 'name' in data:
            if not data['name'].strip():
                return jsonify({'error': 'Item name cannot be empty'}), 400
            item.name = data['name']
        
        if 'expected_amount' in data:
            try:
                expected_amount = float(data['expected_amount'])
                if expected_amount < 0:
                    return jsonify({'error': 'Expected amount cannot be negative'}), 400
                item.expected_amount = expected_amount
            except (ValueError, TypeError):
                return jsonify({'error': 'Invalid expected amount'}), 400
        
        if 'percentage' in data:
            try:
                percentage = float(data['percentage'])
                if not (0 <= percentage <= 100):
                    return jsonify({'error': 'Percentage must be between 0 and 100'}), 400
                item.percentage = percentage
            except (ValueError, TypeError):
                return jsonify({'error': 'Invalid percentage'}), 400

        item.updated_at = datetime.utcnow()
        
        # Update the parent budget's timestamp as well
        budget = Budget.query.get(item.budget_id)
        if budget:
            budget.updated_at = datetime.utcnow()

        db.session.commit()
        
        return jsonify(item.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to update budget item', 'details': str(e)}), 500

@budget_bp.route('/budget/summary', methods=['GET'])
@token_required
def get_budget_summary():
    """Get budget summary with variance calculations."""
    try:
        budget = Budget.query.filter_by(user_id=user_id).order_by(Budget.created_at.desc()).first()
        
        if not budget:
            return jsonify({'error': 'No budget found'}), 404
        
        variance_data = budget.calculate_variance()
        
        # Get item-level summaries
        items_summary = []
        for item in budget.items:
            item_variance = item.get_variance()
            items_summary.append({
                'id': item.id,
                'name': item.name,
                'expected_amount': item.expected_amount,
                'actual_amount': item.actual_amount,
                'variance': item_variance['variance'],
                'variance_percentage': item_variance['variance_percentage']
            })
        
        summary = {
            'budget_id': budget.id,
            'budget_name': budget.name,
            'total_expected': variance_data['total_expected'],
            'total_actual': variance_data['total_actual'],
            'variance': variance_data['variance'],
            'variance_percentage': variance_data['variance_percentage'],
            'items_summary': items_summary
        }
        
        return jsonify(summary)
    
    except Exception as e:
        return jsonify({'error': 'Failed to get budget summary', 'details': str(e)}), 500

@budget_bp.route('/budgets', methods=['GET'])
@token_required
def get_all_budgets(user_id):
    """Get all budgets for the user."""
    try:
        budgets = Budget.query.filter_by(user_id=user_id).order_by(Budget.created_at.desc()).all()
        return jsonify([budget.to_dict() for budget in budgets])
    except Exception as e:
        return jsonify({'error': 'Failed to retrieve budgets', 'details': str(e)}), 500

@budget_bp.route('/budget/<int:budget_id>/export/csv', methods=['GET'])
@token_required
def export_budget_csv(budget_id, user_id):
    """Export a budget to a CSV file."""
    try:
        budget = Budget.query.filter_by(id=budget_id, user_id=user_id).first_or_404()

        output = io.StringIO()
        writer = csv.writer(output)

        # Write header
        writer.writerow(['Item Name', 'Expected Amount', 'Actual Amount', 'Variance'])

        # Write data
        for item in budget.items:
            variance = item.actual_amount - item.expected_amount
            writer.writerow([item.name, item.expected_amount, item.actual_amount, variance])

        output.seek(0)

        response = make_response(output.getvalue())
        response.headers["Content-Disposition"] = f"attachment; filename=budget_{budget.id}_export.csv"
        response.headers["Content-type"] = "text/csv"

        return response

    except Exception as e:
        return jsonify({'error': 'Failed to export budget', 'details': str(e)}), 500

@budget_bp.route('/budget/<int:budget_id>/export/pdf', methods=['GET'])
@token_required
def export_budget_pdf(budget_id, user_id):
    """Export a budget to a PDF file."""
    try:
        budget = Budget.query.filter_by(id=budget_id, user_id=user_id).first_or_404()

        pdf = FPDF()
        pdf.add_page()
        pdf.set_font("Arial", size=12)

        pdf.cell(200, 10, txt=f"Budget Report: {budget.name}", ln=1, align="C")

        pdf.cell(200, 10, txt=f'Date Range: {budget.start_date.strftime("%Y-%m-%d")} to {budget.end_date.strftime("%Y-%m-%d")}', ln=1, align='C')
        pdf.cell(200, 10, txt=f'Total Budget: {budget.total_amount}', ln=1, align='C')
        pdf.ln(10)

        # Table Header
        pdf.set_font('Arial', 'B', 12)
        pdf.cell(60, 10, 'Item Name', 1)
        pdf.cell(40, 10, 'Expected', 1)
        pdf.cell(40, 10, 'Actual', 1)
        pdf.cell(30, 10, 'Variance', 1)
        pdf.ln()

        # Table Rows
        pdf.set_font('Arial', '', 12)
        for item in budget.items:
            variance = item.actual_amount - item.expected_amount
            pdf.cell(60, 10, item.name, 1)
            pdf.cell(40, 10, str(item.expected_amount), 1)
            pdf.cell(40, 10, str(item.actual_amount), 1)
            pdf.cell(30, 10, str(variance), 1)
            pdf.ln()

        pdf_bytes = pdf.output(dest='S').encode('latin-1')
        response = make_response(pdf_bytes)
        response.headers["Content-Disposition"] = f"attachment; filename=budget_{budget.id}_export.pdf"
        response.headers["Content-type"] = "application/pdf"

        return response

    except Exception as e:
        print(f"Error exporting PDF: {e}")
        return jsonify({'error': 'Failed to export budget to PDF', 'details': str(e)}), 500

@budget_bp.route('/budget/<int:budget_id>/export/excel', methods=['GET'])
@token_required
def export_budget_excel(budget_id, user_id):
    """Export a budget to an Excel file."""
    try:
        budget = Budget.query.filter_by(id=budget_id, user_id=user_id).first_or_404()

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Budget Report"

        # Title
        ws.cell(row=1, column=1, value=f'Budget Report: {budget.name}')
        ws.merge_cells('A1:D1')

        # Summary
        ws.cell(row=2, column=1, value=f'Date Range: {budget.start_date.strftime("%Y-%m-%d")} to {budget.end_date.strftime("%Y-%m-%d")}')
        ws.merge_cells('A2:D2')
        ws.cell(row=3, column=1, value=f'Total Budget: {budget.total_amount}')
        ws.merge_cells('A3:D3')

        # Table Header
        ws.cell(row=5, column=1, value='Item Name')
        ws.cell(row=5, column=2, value='Expected Amount')
        ws.cell(row=5, column=3, value='Actual Amount')
        ws.cell(row=5, column=4, value='Variance')

        # Table Rows
        row = 6
        for item in budget.items:
            variance = item.actual_amount - item.expected_amount
            ws.cell(row=row, column=1, value=item.name)
            ws.cell(row=row, column=2, value=item.expected_amount)
            ws.cell(row=row, column=3, value=item.actual_amount)
            ws.cell(row=row, column=4, value=variance)
            row += 1

        # Save to a virtual file
        virtual_workbook = io.BytesIO()
        wb.save(virtual_workbook)
        virtual_workbook.seek(0)

        response = make_response(virtual_workbook.read())
        response.headers["Content-Disposition"] = f"attachment; filename=budget_{budget.id}_export.xlsx"
        response.headers["Content-type"] = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

        return response

    except Exception as e:
        return jsonify({'error': 'Failed to export budget to Excel', 'details': str(e)}), 500

