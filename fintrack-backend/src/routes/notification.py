from flask import Blueprint, jsonify, request
from src.models.user import db
from src.models.notification import Notification
from src.routes.auth import token_required
from datetime import datetime

notification_bp = Blueprint('notifications', __name__)

@notification_bp.route('/notifications', methods=['GET'])
@token_required
def get_notifications(user_id):
    notifications = Notification.query.filter_by(user_id=user_id).order_by(Notification.created_at.desc()).all()
    return jsonify([n.to_dict() for n in notifications])

@notification_bp.route('/notifications/<int:notification_id>/read', methods=['PUT'])
@token_required
def mark_notification_as_read(user_id, notification_id):
    notification = Notification.query.filter_by(id=notification_id, user_id=user_id).first_or_404()
    notification.read_status = True
    db.session.commit()
    return jsonify(notification.to_dict())
