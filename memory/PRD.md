# POSH Training Portal - Product Requirements Document

## Original Problem Statement
Build a website regarding POSH training. Login-based access with content under different menus with topics. 8 types of quiz (20 questions each, 4 options MCQ). Admin section for quiz management. Users access single quiz type based on role. Certificate issued on 80%+ marks.

## User Choices
- Authentication: JWT-based email/password
- User Roles: Admin + 8 quiz types (quiz_type_1 to quiz_type_8)
- Quiz Assignment: Auto-assigned based on role set during user import
- Only imported users can register
- Certificate includes: User name, Quiz name, Score, Date
- Design: Professional/Corporate look

## Architecture
- **Backend**: FastAPI + MongoDB
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Authentication**: JWT tokens with bcrypt password hashing

## Database Collections
1. `users` - Registered users with roles
2. `imported_users` - Admin-imported user whitelist
3. `quiz_types` - 8 quiz types with 20 questions each
4. `quiz_results` - User quiz attempts and scores
5. `training_content` - POSH training content by menu/topic

## Core Features Implemented ✅
1. **Authentication System**
   - Admin setup (one-time)
   - User registration (only imported users)
   - JWT-based login

2. **Admin Dashboard**
   - User import (single/bulk CSV)
   - Quiz management (create/edit/delete quizzes and questions)
   - Training content management
   - View all user results

3. **User Dashboard**
   - Role-based quiz assignment display
   - Training content progress
   - Quiz status and best score
   - Certificate availability status

4. **Training Content**
   - Menu-based organization
   - Topic navigation sidebar
   - Progress tracking
   - Next/Previous navigation

5. **Quiz System**
   - 20 MCQ questions per quiz
   - Question navigator
   - Progress indicator
   - Score calculation (80% pass threshold)

6. **Results & Certificate**
   - Quiz history with pass/fail status
   - Printable certificate for passed users
   - Certificate includes: name, quiz, score, date, ID

## API Endpoints
- `/api/auth/*` - Authentication
- `/api/admin/*` - Admin operations
- `/api/user/*` - User operations

## Implementation Date
February 23, 2026

## Backlog / Future Enhancements
### P0 (Critical)
- None

### P1 (High Priority)
- Add remaining 7 quiz types (quiz_type_2 to quiz_type_8)
- Add more training content for each menu

### P2 (Nice to Have)
- Email notifications for quiz completion
- Admin analytics dashboard with charts
- PDF certificate download option
- Quiz time limits
- Question randomization
- User progress reports
