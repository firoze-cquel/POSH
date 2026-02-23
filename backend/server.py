from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import csv
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'posh-training-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="POSH Training Portal API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# ============== MODELS ==============

class ImportedUser(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str  # quiz_type_1 to quiz_type_8
    registered: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    password_hash: str
    role: str
    is_admin: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class AdminLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    token: str
    user: dict

class QuizQuestion(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question: str
    options: List[str]  # 4 options
    correct_answer: int  # index 0-3

class QuizType(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    quiz_type: str  # quiz_type_1 to quiz_type_8
    title: str
    description: str
    questions: List[QuizQuestion] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuizTypeCreate(BaseModel):
    quiz_type: str
    title: str
    description: str

class QuestionCreate(BaseModel):
    question: str
    options: List[str]
    correct_answer: int

class QuizResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_email: str
    user_name: str
    quiz_type: str
    quiz_title: str
    score: int
    total_questions: int
    percentage: float
    passed: bool
    answers: List[dict]  # [{question_id, selected, correct}]
    completed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuizSubmission(BaseModel):
    quiz_type: str
    answers: List[dict]  # [{question_id, selected_answer}]

class TrainingContent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    menu_id: str
    menu_title: str
    topic_id: str
    topic_title: str
    content: str
    order: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ContentCreate(BaseModel):
    menu_id: str
    menu_title: str
    topic_id: str
    topic_title: str
    content: str
    order: int = 0

class ImportUsersRequest(BaseModel):
    users: List[dict]  # [{email, name, role}]

# ============== HELPER FUNCTIONS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8'))

def create_token(user_id: str, email: str, role: str, is_admin: bool) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "is_admin": is_admin,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    user = await get_current_user(credentials)
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(data: UserRegister):
    # Check if user is in imported list
    imported_user = await db.imported_users.find_one({"email": data.email.lower()}, {"_id": 0})
    if not imported_user:
        raise HTTPException(status_code=400, detail="Email not authorized. Please contact your administrator.")
    
    if imported_user.get("registered"):
        raise HTTPException(status_code=400, detail="User already registered. Please login.")
    
    # Check if already registered
    existing = await db.users.find_one({"email": data.email.lower()}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="User already registered")
    
    # Create user
    user = User(
        email=data.email.lower(),
        name=data.name,
        password_hash=hash_password(data.password),
        role=imported_user["role"],
        is_admin=False
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    
    # Update imported user as registered
    await db.imported_users.update_one(
        {"email": data.email.lower()},
        {"$set": {"registered": True}}
    )
    
    token = create_token(user.id, user.email, user.role, user.is_admin)
    
    return TokenResponse(
        token=token,
        user={
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "is_admin": user.is_admin
        }
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email.lower()}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"], user["role"], user.get("is_admin", False))
    
    return TokenResponse(
        token=token,
        user={
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "is_admin": user.get("is_admin", False)
        }
    )

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "is_admin": user.get("is_admin", False)
    }

# ============== ADMIN ROUTES ==============

@api_router.post("/admin/create")
async def create_admin(data: UserRegister):
    # Check if admin exists
    existing = await db.users.find_one({"is_admin": True}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Admin already exists")
    
    user = User(
        email=data.email.lower(),
        name=data.name,
        password_hash=hash_password(data.password),
        role="admin",
        is_admin=True
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    
    token = create_token(user.id, user.email, user.role, user.is_admin)
    
    return TokenResponse(
        token=token,
        user={
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "is_admin": user.is_admin
        }
    )

@api_router.post("/admin/import-users")
async def import_users(data: ImportUsersRequest, admin: dict = Depends(get_admin_user)):
    imported_count = 0
    errors = []
    
    for user_data in data.users:
        try:
            email = user_data.get("email", "").lower().strip()
            name = user_data.get("name", "").strip()
            role = user_data.get("role", "").strip()
            
            if not email or not name or not role:
                errors.append(f"Missing data for user: {email or 'unknown'}")
                continue
            
            # Validate role
            valid_roles = [f"quiz_type_{i}" for i in range(1, 9)]
            if role not in valid_roles:
                errors.append(f"Invalid role '{role}' for user: {email}")
                continue
            
            # Check if already imported
            existing = await db.imported_users.find_one({"email": email}, {"_id": 0})
            if existing:
                errors.append(f"User already imported: {email}")
                continue
            
            imported_user = ImportedUser(
                email=email,
                name=name,
                role=role
            )
            
            doc = imported_user.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            await db.imported_users.insert_one(doc)
            imported_count += 1
            
        except Exception as e:
            errors.append(f"Error importing {user_data.get('email', 'unknown')}: {str(e)}")
    
    return {
        "imported_count": imported_count,
        "errors": errors
    }

@api_router.get("/admin/imported-users")
async def get_imported_users(admin: dict = Depends(get_admin_user)):
    users = await db.imported_users.find({}, {"_id": 0}).to_list(1000)
    return users

@api_router.delete("/admin/imported-users/{user_id}")
async def delete_imported_user(user_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.imported_users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}

@api_router.get("/admin/registered-users")
async def get_registered_users(admin: dict = Depends(get_admin_user)):
    users = await db.users.find({"is_admin": False}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.get("/admin/user-results")
async def get_all_user_results(admin: dict = Depends(get_admin_user)):
    results = await db.quiz_results.find({}, {"_id": 0}).to_list(1000)
    return results

# ============== QUIZ MANAGEMENT ROUTES ==============

@api_router.post("/admin/quizzes")
async def create_quiz_type(data: QuizTypeCreate, admin: dict = Depends(get_admin_user)):
    # Check if quiz type exists
    existing = await db.quiz_types.find_one({"quiz_type": data.quiz_type}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Quiz type already exists")
    
    quiz = QuizType(
        quiz_type=data.quiz_type,
        title=data.title,
        description=data.description
    )
    
    doc = quiz.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.quiz_types.insert_one(doc)
    
    return quiz.model_dump()

@api_router.get("/admin/quizzes")
async def get_all_quizzes(admin: dict = Depends(get_admin_user)):
    quizzes = await db.quiz_types.find({}, {"_id": 0}).to_list(100)
    return quizzes

@api_router.get("/admin/quizzes/{quiz_type}")
async def get_quiz_by_type(quiz_type: str, admin: dict = Depends(get_admin_user)):
    quiz = await db.quiz_types.find_one({"quiz_type": quiz_type}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return quiz

@api_router.put("/admin/quizzes/{quiz_type}")
async def update_quiz(quiz_type: str, data: QuizTypeCreate, admin: dict = Depends(get_admin_user)):
    result = await db.quiz_types.update_one(
        {"quiz_type": quiz_type},
        {"$set": {
            "title": data.title,
            "description": data.description,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return {"message": "Quiz updated"}

@api_router.delete("/admin/quizzes/{quiz_type}")
async def delete_quiz(quiz_type: str, admin: dict = Depends(get_admin_user)):
    result = await db.quiz_types.delete_one({"quiz_type": quiz_type})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return {"message": "Quiz deleted"}

@api_router.post("/admin/quizzes/{quiz_type}/questions")
async def add_question(quiz_type: str, data: QuestionCreate, admin: dict = Depends(get_admin_user)):
    if len(data.options) != 4:
        raise HTTPException(status_code=400, detail="Question must have exactly 4 options")
    
    if data.correct_answer < 0 or data.correct_answer > 3:
        raise HTTPException(status_code=400, detail="Correct answer must be 0-3")
    
    question = QuizQuestion(
        question=data.question,
        options=data.options,
        correct_answer=data.correct_answer
    )
    
    result = await db.quiz_types.update_one(
        {"quiz_type": quiz_type},
        {
            "$push": {"questions": question.model_dump()},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    return question.model_dump()

@api_router.put("/admin/quizzes/{quiz_type}/questions/{question_id}")
async def update_question(quiz_type: str, question_id: str, data: QuestionCreate, admin: dict = Depends(get_admin_user)):
    quiz = await db.quiz_types.find_one({"quiz_type": quiz_type}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    questions = quiz.get("questions", [])
    question_found = False
    for i, q in enumerate(questions):
        if q["id"] == question_id:
            questions[i] = {
                "id": question_id,
                "question": data.question,
                "options": data.options,
                "correct_answer": data.correct_answer
            }
            question_found = True
            break
    
    if not question_found:
        raise HTTPException(status_code=404, detail="Question not found")
    
    await db.quiz_types.update_one(
        {"quiz_type": quiz_type},
        {
            "$set": {
                "questions": questions,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"message": "Question updated"}

@api_router.delete("/admin/quizzes/{quiz_type}/questions/{question_id}")
async def delete_question(quiz_type: str, question_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.quiz_types.update_one(
        {"quiz_type": quiz_type},
        {
            "$pull": {"questions": {"id": question_id}},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    return {"message": "Question deleted"}

# ============== CONTENT MANAGEMENT ROUTES ==============

@api_router.post("/admin/content")
async def create_content(data: ContentCreate, admin: dict = Depends(get_admin_user)):
    content = TrainingContent(
        menu_id=data.menu_id,
        menu_title=data.menu_title,
        topic_id=data.topic_id,
        topic_title=data.topic_title,
        content=data.content,
        order=data.order
    )
    
    doc = content.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.training_content.insert_one(doc)
    
    return content.model_dump()

@api_router.get("/admin/content")
async def get_all_content(admin: dict = Depends(get_admin_user)):
    content = await db.training_content.find({}, {"_id": 0}).sort("order", 1).to_list(1000)
    return content

@api_router.put("/admin/content/{content_id}")
async def update_content(content_id: str, data: ContentCreate, admin: dict = Depends(get_admin_user)):
    result = await db.training_content.update_one(
        {"id": content_id},
        {"$set": {
            "menu_id": data.menu_id,
            "menu_title": data.menu_title,
            "topic_id": data.topic_id,
            "topic_title": data.topic_title,
            "content": data.content,
            "order": data.order,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Content not found")
    return {"message": "Content updated"}

@api_router.delete("/admin/content/{content_id}")
async def delete_content(content_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.training_content.delete_one({"id": content_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Content not found")
    return {"message": "Content deleted"}

# ============== USER ROUTES ==============

@api_router.get("/user/content")
async def get_user_content(user: dict = Depends(get_current_user)):
    content = await db.training_content.find({}, {"_id": 0}).sort("order", 1).to_list(1000)
    
    # Group by menu
    menus = {}
    for item in content:
        menu_id = item["menu_id"]
        if menu_id not in menus:
            menus[menu_id] = {
                "id": menu_id,
                "title": item["menu_title"],
                "topics": []
            }
        menus[menu_id]["topics"].append({
            "id": item["topic_id"],
            "title": item["topic_title"],
            "content": item["content"]
        })
    
    return list(menus.values())

@api_router.get("/user/quiz")
async def get_user_quiz(user: dict = Depends(get_current_user)):
    quiz_type = user["role"]
    quiz = await db.quiz_types.find_one({"quiz_type": quiz_type}, {"_id": 0})
    
    if not quiz:
        return None
    
    # Remove correct answers for user
    questions = []
    for q in quiz.get("questions", []):
        questions.append({
            "id": q["id"],
            "question": q["question"],
            "options": q["options"]
        })
    
    return {
        "quiz_type": quiz["quiz_type"],
        "title": quiz["title"],
        "description": quiz["description"],
        "questions": questions
    }

@api_router.post("/user/quiz/submit")
async def submit_quiz(data: QuizSubmission, user: dict = Depends(get_current_user)):
    # Verify quiz type matches user role
    if data.quiz_type != user["role"]:
        raise HTTPException(status_code=403, detail="You can only submit your assigned quiz")
    
    # Get quiz with correct answers
    quiz = await db.quiz_types.find_one({"quiz_type": data.quiz_type}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    # Calculate score
    questions_map = {q["id"]: q for q in quiz.get("questions", [])}
    correct_count = 0
    answers_detail = []
    
    for answer in data.answers:
        question_id = answer.get("question_id")
        selected = answer.get("selected_answer")
        
        if question_id in questions_map:
            correct = questions_map[question_id]["correct_answer"]
            is_correct = selected == correct
            if is_correct:
                correct_count += 1
            
            answers_detail.append({
                "question_id": question_id,
                "selected": selected,
                "correct": correct,
                "is_correct": is_correct
            })
    
    total = len(quiz.get("questions", []))
    percentage = (correct_count / total * 100) if total > 0 else 0
    passed = percentage >= 80
    
    # Save result
    result = QuizResult(
        user_id=user["id"],
        user_email=user["email"],
        user_name=user["name"],
        quiz_type=data.quiz_type,
        quiz_title=quiz["title"],
        score=correct_count,
        total_questions=total,
        percentage=round(percentage, 2),
        passed=passed,
        answers=answers_detail
    )
    
    doc = result.model_dump()
    doc['completed_at'] = doc['completed_at'].isoformat()
    await db.quiz_results.insert_one(doc)
    
    return {
        "id": result.id,
        "score": correct_count,
        "total_questions": total,
        "percentage": round(percentage, 2),
        "passed": passed,
        "quiz_title": quiz["title"]
    }

@api_router.get("/user/results")
async def get_user_results(user: dict = Depends(get_current_user)):
    results = await db.quiz_results.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("completed_at", -1).to_list(100)
    return results

@api_router.get("/user/certificate/{result_id}")
async def get_certificate(result_id: str, user: dict = Depends(get_current_user)):
    result = await db.quiz_results.find_one(
        {"id": result_id, "user_id": user["id"]},
        {"_id": 0}
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    
    if not result.get("passed"):
        raise HTTPException(status_code=400, detail="Certificate not available - score below 80%")
    
    return {
        "user_name": result["user_name"],
        "quiz_title": result["quiz_title"],
        "score": result["percentage"],
        "date": result["completed_at"],
        "certificate_id": result["id"]
    }

# ============== PUBLIC ROUTES ==============

@api_router.get("/")
async def root():
    return {"message": "POSH Training Portal API"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
