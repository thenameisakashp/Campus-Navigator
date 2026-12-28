from flask import Blueprint, jsonify, request, current_app, send_from_directory
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from datetime import datetime
import os, uuid
from backend.app import db
from backend.app.models.gallery import GallerySubmission, GalleryLike, GalleryComment
from backend.app.models.user import User
from backend.app.routes.auth import role_required

gallery_bp = Blueprint('gallery', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp', 'gif'}
MAX_FILE_SIZE = 16 * 1024 * 1024  # 16MB


def _allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def _save_uploaded_file(file):
    """Securely save an uploaded file and return the public URL path."""
    if not file or file.filename == '':
        return None
    if not _allowed_file(file.filename):
        return None
    filename = secure_filename(file.filename)
    unique_name = f"{uuid.uuid4().hex}_{filename}"
    upload_folder = current_app.config['UPLOAD_FOLDER']
    os.makedirs(upload_folder, exist_ok=True)
    file_path = os.path.join(upload_folder, unique_name)
    file.save(file_path)
    return f"/api/gallery/uploads/{unique_name}"


@gallery_bp.route('/uploads/<path:filename>')
def uploaded_file(filename):
    """Serve uploaded files (event covers, gallery submissions)."""
    return send_from_directory(current_app.config['UPLOAD_FOLDER'], filename)


@gallery_bp.route('/', methods=['GET'])
def list_submissions():
    """List approved gallery submissions with pagination, search, category filter."""
    page = request.args.get('page', 1, type=int)
    per_page = min(request.args.get('per_page', 20, type=int), 100)
    search = request.args.get('search', '').strip()
    category = request.args.get('category', '').strip()

    q = GallerySubmission.query.filter_by(status='approved')

    if search:
        q = q.filter(
            GallerySubmission.title.ilike(f'%{search}%')
            | GallerySubmission.description.ilike(f'%{search}%')
        )
    if category:
        q = q.filter_by(category=category)

    q = q.order_by(GallerySubmission.submitted_at.desc())
    pagination = q.paginate(page=page, per_page=per_page, error_out=False)

    submissions = []
    for s in pagination.items:
        user = User.query.get(s.user_id)
        submissions.append({
            'id': s.id,
            'user_id': s.user_id,
            'username': user.username if user else 'Unknown',
            'full_name': user.full_name if user else 'Unknown',
            'image_url': s.image_url,
            'title': s.title,
            'description': s.description,
            'category': s.category,
            'status': s.status,
            'submitted_at': s.submitted_at.isoformat() if s.submitted_at else None,
            'like_count': s.likes.count(),
            'comment_count': s.comments.count(),
        })

    return jsonify({
        'submissions': submissions,
        'page': page,
        'per_page': per_page,
        'total': pagination.total,
        'pages': pagination.pages,
    }), 200


@gallery_bp.route('/<int:submission_id>', methods=['GET'])
def get_submission(submission_id):
    s = GallerySubmission.query.get_or_404(submission_id)
    user = User.query.get(s.user_id)
    return jsonify({
        'id': s.id,
        'user_id': s.user_id,
        'username': user.username if user else 'Unknown',
        'full_name': user.full_name if user else 'Unknown',
        'image_url': s.image_url,
        'title': s.title,
        'description': s.description,
        'category': s.category,
        'status': s.status,
        'submitted_at': s.submitted_at.isoformat() if s.submitted_at else None,
        'like_count': s.likes.count(),
        'comment_count': s.comments.count(),
    }), 200


@gallery_bp.route('/', methods=['POST'])
@jwt_required()
def submit_submission():
    """Submit a gallery memory with file upload (status = pending)."""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or not user.is_active:
        return jsonify({'error': 'User not found or inactive'}), 404

    title = request.form.get('title', '').strip()
    description = request.form.get('description', '').strip()
    category = request.form.get('category', '').strip() or None
    event_id = request.form.get('event_id', type=int)

    if not title:
        return jsonify({'error': 'Title is required'}), 400

    file = request.files.get('image')
    image_url = _save_uploaded_file(file)
    if not image_url:
        return jsonify({
            'error': 'Valid image file is required (png, jpg, jpeg, webp, gif, max 16MB)'
        }), 400

    submission = GallerySubmission(
        user_id=user_id,
        event_id=event_id,
        image_url=image_url,
        title=title,
        description=description,
        category=category,
        status='pending',
    )
    db.session.add(submission)
    db.session.commit()

    return jsonify({
        'msg': 'Submission created successfully. Awaiting moderation approval.',
        'submission': {
            'id': submission.id,
            'title': submission.title,
            'status': submission.status,
        }
    }), 201


@gallery_bp.route('/<int:submission_id>/like', methods=['POST'])
@jwt_required()
def toggle_like(submission_id):
    user_id = get_jwt_identity()
    submission = GallerySubmission.query.get_or_404(submission_id)

    existing = GalleryLike.query.filter_by(user_id=user_id, submission_id=submission_id).first()
    if existing:
        db.session.delete(existing)
        db.session.commit()
        return jsonify({'msg': 'Unliked', 'liked': False}), 200
    else:
        like = GalleryLike(user_id=user_id, submission_id=submission_id)
        db.session.add(like)
        db.session.commit()
        return jsonify({'msg': 'Liked', 'liked': True}), 201


@gallery_bp.route('/<int:submission_id>/comments', methods=['GET'])
def get_comments(submission_id):
    submission = GallerySubmission.query.get_or_404(submission_id)
    comments = []
    for c in submission.comments.order_by(GalleryComment.created_at.asc()).all():
        user = User.query.get(c.user_id)
        comments.append({
            'id': c.id,
            'user_id': c.user_id,
            'username': user.username if user else 'Unknown',
            'full_name': user.full_name if user else 'Unknown',
            'content': c.content,
            'created_at': c.created_at.isoformat() if c.created_at else None,
        })
    return jsonify(comments), 200


@gallery_bp.route('/<int:submission_id>/comments', methods=['POST'])
@jwt_required()
def add_comment(submission_id):
    user_id = get_jwt_identity()
    submission = GallerySubmission.query.get_or_404(submission_id)
    data = request.get_json()
    content = data.get('content', '').strip() if data else ''

    if not content:
        return jsonify({'error': 'Comment content is required'}), 400

    comment = GalleryComment(user_id=user_id, submission_id=submission_id, content=content)
    db.session.add(comment)
    db.session.commit()

    return jsonify({
        'id': comment.id,
        'content': comment.content,
        'created_at': comment.created_at.isoformat() if comment.created_at else None,
    }), 201


@gallery_bp.route('/comments/<int:comment_id>', methods=['DELETE'])
@jwt_required()
def delete_comment(comment_id):
    user_id = get_jwt_identity()
    comment = GalleryComment.query.get_or_404(comment_id)

    if comment.user_id != user_id:
        return jsonify({'error': 'Can only delete your own comments'}), 403

    db.session.delete(comment)
    db.session.commit()
    return jsonify({'msg': 'Comment deleted successfully'}), 200
