from flask import Blueprint, jsonify, request
from src.models.user import User, db
from src.routes.auth import token_required

user_bp = Blueprint('user', __name__)

@user_bp.route('/users', methods=['GET'])
@token_required
def get_users(user_id): # Added user_id argument
    # Only allow admin users to get all users, or remove this endpoint if not needed
    # For now, we'll restrict it to the current user's data if no admin concept
    user = User.query.get_or_404(user_id) # Use user_id from token
    return jsonify(user.to_dict()) # Return only the current user's data

@user_bp.route('/users', methods=['POST'])
def create_user():
    # This endpoint is for creating users, which is handled by auth_bp.register
    # It should ideally be removed or protected for admin use only.
    return jsonify({'error': 'User creation handled by /api/auth/register'}), 405

@user_bp.route('/users/<int:requested_user_id>', methods=['GET']) # Renamed path parameter
@token_required
def get_user(requested_user_id, user_id): # Added user_id argument
    if requested_user_id != user_id: # Compare requested_user_id with user_id from token
        return jsonify({'error': 'Unauthorized access'}), 403
    user = User.query.get_or_404(requested_user_id) # Use requested_user_id
    return jsonify(user.to_dict())

@user_bp.route('/users/<int:requested_user_id>', methods=['PUT']) # Renamed path parameter
@token_required
def update_user(requested_user_id, user_id): # Added user_id argument
    if requested_user_id != user_id: # Compare requested_user_id with user_id from token
        return jsonify({'error': 'Unauthorized access'}), 403
    user = User.query.get_or_404(requested_user_id) # Use requested_user_id
    data = request.json
    user.username = data.get('username', user.username)
    user.email = data.get('email', user.email)
    user.preferred_language = data.get('preferred_language', user.preferred_language)
    db.session.commit()
    return jsonify(user.to_dict())

@user_bp.route('/users/<int:requested_user_id>', methods=['DELETE']) # Renamed path parameter
@token_required
def delete_user(requested_user_id, user_id): # Added user_id argument
    if requested_user_id != user_id: # Compare requested_user_id with user_id from token
        return jsonify({'error': 'Unauthorized access'}), 403
    user = User.query.get_or_404(requested_user_id) # Use requested_user_id
    db.session.delete(user)
    db.session.commit()
    return '', 204
