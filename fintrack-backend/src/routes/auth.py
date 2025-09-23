from flask import Blueprint, jsonify, request
from werkzeug.security import generate_password_hash, check_password_hash
import jwt
from datetime import datetime, timedelta
from functools import wraps
from src.models.user import User, db

auth_bp = Blueprint('auth', __name__)

# JWT Configuration
SECRET_KEY = 'fintrack-sa-secret-key-2025'  # In production, use environment variable
ALGORITHM = 'HS256'
ACCESS_TOKEN_EXPIRE_MINUTES = 30

def create_access_token(user_id, username):
    """Create JWT access token."""
    payload = {
        'user_id': user_id,
        'username': username,
        'exp': datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
        'iat': datetime.utcnow()
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    return token

def verify_token(token):
    """Verify JWT token and return user data."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

def token_required(f):
    """Decorator to require valid JWT token."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        # Get token from Authorization header
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            try:
                token = auth_header.split(" ")[1]  # Bearer <token>
            except IndexError:
                return jsonify({'error': 'Invalid token format'}), 401
        
        if not token:
            return jsonify({'error': 'Token is missing'}), 401
        
        # Verify token
        payload = verify_token(token)
        if payload is None:
            return jsonify({'error': 'Token is invalid or expired'}), 401
        
        # Add user info to request context
        request.current_user = payload
        return f(*args, **kwargs)
    
    return decorated

@auth_bp.route('/register', methods=['POST'])
def register():
    """Register a new user (for future multi-user support)."""
    try:
        data = request.json
        
        # Validate required fields
        if not data.get('username') or not data.get('email') or not data.get('password'):
            return jsonify({'error': 'Username, email, and password are required'}), 400
        
        # Check if user already exists
        if User.query.filter_by(username=data['username']).first():
            return jsonify({'error': 'Username already exists'}), 409
        
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'Email already exists'}), 409
        
        # Create new user
        password_hash = generate_password_hash(data['password'])
        user = User(
            username=data['username'],
            email=data['email'],
            password_hash=password_hash
        )
        
        db.session.add(user)
        db.session.commit()
        
        # Create access token
        token = create_access_token(user.id, user.username)
        
        return jsonify({
            'message': 'User registered successfully',
            'user': user.to_dict(),
            'access_token': token
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Registration failed', 'details': str(e)}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    """Login user and return JWT token."""
    try:
        data = request.json
        
        if not data.get('username') or not data.get('password'):
            return jsonify({'error': 'Username and password are required'}), 400
        
        # For MVP, create default user if not exists
        user = User.query.filter_by(username=data['username']).first()
        
        if not user:
            # Create default user for MVP
            if data['username'] == 'demo' and data['password'] == 'demo123':
                password_hash = generate_password_hash('demo123')
                user = User(
                    username='demo',
                    email='demo@fintrack.sa',
                    password_hash=password_hash
                )
                db.session.add(user)
                db.session.commit()
            else:
                return jsonify({'error': 'Invalid credentials'}), 401
        
        # Verify password
        if hasattr(user, 'password_hash'):
            if not check_password_hash(user.password_hash, data['password']):
                return jsonify({'error': 'Invalid credentials'}), 401
        else:
            # For existing users without password_hash, allow demo login
            if data['username'] != 'demo' or data['password'] != 'demo123':
                return jsonify({'error': 'Invalid credentials'}), 401
        
        # Create access token
        token = create_access_token(user.id, user.username)
        
        return jsonify({
            'message': 'Login successful',
            'user': user.to_dict(),
            'access_token': token
        })
    
    except Exception as e:
        return jsonify({'error': 'Login failed', 'details': str(e)}), 500

@auth_bp.route('/verify', methods=['GET'])
@token_required
def verify():
    """Verify token validity."""
    return jsonify({
        'message': 'Token is valid',
        'user': request.current_user
    })

@auth_bp.route('/demo-token', methods=['GET'])
def get_demo_token():
    """Get demo token for MVP testing (remove in production)."""
    try:
        # Create or get demo user
        user = User.query.filter_by(username='demo').first()
        if not user:
            password_hash = generate_password_hash('demo123')
            user = User(
                username='demo',
                email='demo@fintrack.sa',
                password_hash=password_hash
            )
            db.session.add(user)
            db.session.commit()
        
        token = create_access_token(user.id, user.username)
        
        return jsonify({
            'access_token': token,
            'user': user.to_dict(),
            'message': 'Demo token generated'
        })
    
    except Exception as e:
        return jsonify({'error': 'Failed to generate demo token', 'details': str(e)}), 500

