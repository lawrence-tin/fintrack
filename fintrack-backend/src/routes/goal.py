from flask import Blueprint, jsonify, request
from src.models.user import db
from src.models.goal import Goal
from src.models.goal_contribution import GoalContribution
from src.routes.auth import token_required
from datetime import datetime

goal_bp = Blueprint('goals', __name__)

@goal_bp.route('/goals', methods=['POST'])
@token_required
def create_goal(user_id):
    data = request.get_json()
    name = data.get('name')
    target_amount = data.get('target_amount')
    target_date_str = data.get('target_date')

    if not name or not target_amount:
        return jsonify({'error': 'Name and target amount are required'}), 400

    target_date = None
    if target_date_str:
        try:
            target_date = datetime.strptime(target_date_str, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400

    new_goal = Goal(
        user_id=user_id,
        name=name,
        target_amount=target_amount,
        current_amount=data.get('current_amount', 0.0),
        target_date=target_date
    )

    db.session.add(new_goal)
    db.session.commit()

    return jsonify(new_goal.to_dict()), 201

@goal_bp.route('/goals', methods=['GET'])
@token_required
def get_goals(user_id):
    goals = Goal.query.filter_by(user_id=user_id).all()
    return jsonify([goal.to_dict() for goal in goals])

@goal_bp.route('/goals/<int:goal_id>', methods=['GET'])
@token_required
def get_goal(user_id, goal_id):
    goal = Goal.query.filter_by(id=goal_id, user_id=user_id).first_or_404()
    return jsonify(goal.to_dict())

@goal_bp.route('/goals/<int:goal_id>', methods=['PUT'])
@token_required
def update_goal(user_id, goal_id):
    goal = Goal.query.filter_by(id=goal_id, user_id=user_id).first_or_404()
    data = request.get_json()

    goal.name = data.get('name', goal.name)
    goal.target_amount = data.get('target_amount', goal.target_amount)
    goal.current_amount = data.get('current_amount', goal.current_amount)
    
    target_date_str = data.get('target_date')
    if target_date_str:
        try:
            goal.target_date = datetime.strptime(target_date_str, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400

    db.session.commit()
    return jsonify(goal.to_dict())

@goal_bp.route('/goals/<int:goal_id>', methods=['DELETE'])
@token_required
def delete_goal(user_id, goal_id):
    goal = Goal.query.filter_by(id=goal_id, user_id=user_id).first_or_404()
    db.session.delete(goal)
    db.session.commit()
    return '', 204

@goal_bp.route('/goals/<int:goal_id>/contribute', methods=['POST'])
@token_required
def add_contribution(user_id, goal_id):
    goal = Goal.query.filter_by(id=goal_id, user_id=user_id).first_or_404()
    data = request.get_json()
    amount = data.get('amount')

    if not amount or not isinstance(amount, (int, float)) or amount <= 0:
        return jsonify({'error': 'A valid positive amount is required'}), 400

    contribution = GoalContribution(
        goal_id=goal.id,
        amount=amount
    )

    goal.current_amount += amount

    db.session.add(contribution)
    db.session.commit()

    return jsonify(goal.to_dict())

@goal_bp.route('/goals/<int:goal_id>/contributions', methods=['GET'])
@token_required
def get_contributions(user_id, goal_id):
    goal = Goal.query.filter_by(id=goal_id, user_id=user_id).first_or_404()
    contributions = [c.to_dict() for c in goal.contributions]
    return jsonify(contributions)

