import requests
import sys
import json
from datetime import datetime

class POSHTrainingAPITester:
    def __init__(self, base_url="https://posh-cert-portal.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.user_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test basic health endpoints"""
        print("\n🔍 Testing Health Endpoints...")
        self.run_test("API Root", "GET", "", 200)
        self.run_test("Health Check", "GET", "health", 200)

    def test_admin_setup(self):
        """Test admin account creation"""
        print("\n🔍 Testing Admin Setup...")
        admin_data = {
            "email": f"admin_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "AdminPass123!",
            "name": "Test Admin"
        }
        
        success, response = self.run_test(
            "Create Admin Account",
            "POST",
            "admin/create",
            200,
            data=admin_data
        )
        
        if success and 'token' in response:
            self.admin_token = response['token']
            self.admin_email = admin_data['email']
            return True
        return False

    def test_admin_login(self):
        """Test admin login"""
        print("\n🔍 Testing Admin Login...")
        if not hasattr(self, 'admin_email'):
            self.log_test("Admin Login", False, "No admin email available")
            return False
            
        login_data = {
            "email": self.admin_email,
            "password": "AdminPass123!"
        }
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.admin_token = response['token']
            return True
        return False

    def test_user_import(self):
        """Test user import functionality"""
        print("\n🔍 Testing User Import...")
        if not self.admin_token:
            self.log_test("User Import", False, "No admin token")
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        test_users = [
            {
                "email": f"user1_{datetime.now().strftime('%H%M%S')}@test.com",
                "name": "Test User 1",
                "role": "quiz_type_1"
            },
            {
                "email": f"user2_{datetime.now().strftime('%H%M%S')}@test.com", 
                "name": "Test User 2",
                "role": "quiz_type_2"
            }
        ]
        
        success, response = self.run_test(
            "Import Users",
            "POST",
            "admin/import-users",
            200,
            data={"users": test_users},
            headers=headers
        )
        
        if success:
            self.test_user_email = test_users[0]["email"]
            return True
        return False

    def test_get_imported_users(self):
        """Test getting imported users"""
        print("\n🔍 Testing Get Imported Users...")
        if not self.admin_token:
            self.log_test("Get Imported Users", False, "No admin token")
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        return self.run_test(
            "Get Imported Users",
            "GET",
            "admin/imported-users",
            200,
            headers=headers
        )[0]

    def test_quiz_creation(self):
        """Test quiz creation"""
        print("\n🔍 Testing Quiz Creation...")
        if not self.admin_token:
            self.log_test("Quiz Creation", False, "No admin token")
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        quiz_data = {
            "quiz_type": "quiz_type_1",
            "title": "POSH Training Quiz Type 1",
            "description": "Basic POSH awareness quiz"
        }
        
        success, response = self.run_test(
            "Create Quiz Type",
            "POST",
            "admin/quizzes",
            200,
            data=quiz_data,
            headers=headers
        )
        
        if success:
            self.quiz_type = quiz_data["quiz_type"]
            return True
        return False

    def test_add_questions(self):
        """Test adding questions to quiz"""
        print("\n🔍 Testing Add Questions...")
        if not self.admin_token or not hasattr(self, 'quiz_type'):
            self.log_test("Add Questions", False, "Missing admin token or quiz type")
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # Add 5 sample questions (need 20 for full quiz)
        questions = [
            {
                "question": "What does POSH stand for?",
                "options": [
                    "Prevention of Sexual Harassment",
                    "Protection of Sexual Health", 
                    "Policy on Sexual Harassment",
                    "Prevention of Social Harassment"
                ],
                "correct_answer": 0
            },
            {
                "question": "Who can file a complaint under POSH Act?",
                "options": [
                    "Only employees",
                    "Only women employees",
                    "Any aggrieved person",
                    "Only managers"
                ],
                "correct_answer": 2
            },
            {
                "question": "What is the time limit to file a POSH complaint?",
                "options": [
                    "1 month",
                    "3 months", 
                    "6 months",
                    "1 year"
                ],
                "correct_answer": 1
            },
            {
                "question": "POSH Act is applicable to organizations with how many employees?",
                "options": [
                    "5 or more",
                    "10 or more",
                    "15 or more", 
                    "20 or more"
                ],
                "correct_answer": 1
            },
            {
                "question": "What is the role of Internal Committee (IC)?",
                "options": [
                    "To prevent harassment",
                    "To investigate complaints",
                    "To provide training",
                    "All of the above"
                ],
                "correct_answer": 3
            }
        ]
        
        success_count = 0
        for i, question in enumerate(questions):
            success, _ = self.run_test(
                f"Add Question {i+1}",
                "POST",
                f"admin/quizzes/{self.quiz_type}/questions",
                200,
                data=question,
                headers=headers
            )
            if success:
                success_count += 1
        
        return success_count > 0

    def test_content_creation(self):
        """Test training content creation"""
        print("\n🔍 Testing Content Creation...")
        if not self.admin_token:
            self.log_test("Content Creation", False, "No admin token")
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        content_data = {
            "menu_id": "posh_basics",
            "menu_title": "POSH Basics",
            "topic_id": "introduction",
            "topic_title": "Introduction to POSH",
            "content": "The Prevention of Sexual Harassment (POSH) Act, 2013 is a legislative act in India that seeks to protect women from sexual harassment at their place of work.",
            "order": 1
        }
        
        return self.run_test(
            "Create Training Content",
            "POST",
            "admin/content",
            200,
            data=content_data,
            headers=headers
        )[0]

    def test_user_registration(self):
        """Test user registration"""
        print("\n🔍 Testing User Registration...")
        if not hasattr(self, 'test_user_email'):
            self.log_test("User Registration", False, "No test user email")
            return False

        user_data = {
            "email": self.test_user_email,
            "password": "UserPass123!",
            "name": "Test User"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=user_data
        )
        
        if success and 'token' in response:
            self.user_token = response['token']
            return True
        return False

    def test_user_login(self):
        """Test user login"""
        print("\n🔍 Testing User Login...")
        if not hasattr(self, 'test_user_email'):
            self.log_test("User Login", False, "No test user email")
            return False

        login_data = {
            "email": self.test_user_email,
            "password": "UserPass123!"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.user_token = response['token']
            return True
        return False

    def test_user_content_access(self):
        """Test user content access"""
        print("\n🔍 Testing User Content Access...")
        if not self.user_token:
            self.log_test("User Content Access", False, "No user token")
            return False

        headers = {'Authorization': f'Bearer {self.user_token}'}
        return self.run_test(
            "Get User Content",
            "GET",
            "user/content",
            200,
            headers=headers
        )[0]

    def test_user_quiz_access(self):
        """Test user quiz access"""
        print("\n🔍 Testing User Quiz Access...")
        if not self.user_token:
            self.log_test("User Quiz Access", False, "No user token")
            return False

        headers = {'Authorization': f'Bearer {self.user_token}'}
        success, response = self.run_test(
            "Get User Quiz",
            "GET",
            "user/quiz",
            200,
            headers=headers
        )
        
        if success and response:
            self.user_quiz = response
            return True
        return False

    def test_quiz_submission(self):
        """Test quiz submission"""
        print("\n🔍 Testing Quiz Submission...")
        if not self.user_token or not hasattr(self, 'user_quiz'):
            self.log_test("Quiz Submission", False, "Missing user token or quiz data")
            return False

        headers = {'Authorization': f'Bearer {self.user_token}'}
        
        # Submit answers (all correct for 100% score)
        answers = []
        for question in self.user_quiz.get('questions', []):
            answers.append({
                "question_id": question['id'],
                "selected_answer": 0  # Assuming first option is correct for simplicity
            })
        
        submission_data = {
            "quiz_type": self.user_quiz['quiz_type'],
            "answers": answers
        }
        
        success, response = self.run_test(
            "Submit Quiz",
            "POST",
            "user/quiz/submit",
            200,
            data=submission_data,
            headers=headers
        )
        
        if success and 'id' in response:
            self.quiz_result_id = response['id']
            return True
        return False

    def test_user_results(self):
        """Test user results access"""
        print("\n🔍 Testing User Results...")
        if not self.user_token:
            self.log_test("User Results", False, "No user token")
            return False

        headers = {'Authorization': f'Bearer {self.user_token}'}
        return self.run_test(
            "Get User Results",
            "GET",
            "user/results",
            200,
            headers=headers
        )[0]

    def test_certificate_access(self):
        """Test certificate access"""
        print("\n🔍 Testing Certificate Access...")
        if not self.user_token or not hasattr(self, 'quiz_result_id'):
            self.log_test("Certificate Access", False, "Missing user token or result ID")
            return False

        headers = {'Authorization': f'Bearer {self.user_token}'}
        return self.run_test(
            "Get Certificate",
            "GET",
            f"user/certificate/{self.quiz_result_id}",
            200,
            headers=headers
        )[0]

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting POSH Training API Tests...")
        print(f"Testing against: {self.base_url}")
        
        # Basic health checks
        self.test_health_check()
        
        # Admin workflow
        if self.test_admin_setup():
            self.test_admin_login()
            self.test_user_import()
            self.test_get_imported_users()
            self.test_quiz_creation()
            self.test_add_questions()
            self.test_content_creation()
            
            # User workflow
            if self.test_user_registration():
                self.test_user_login()
                self.test_user_content_access()
                if self.test_user_quiz_access():
                    if self.test_quiz_submission():
                        self.test_user_results()
                        self.test_certificate_access()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = POSHTrainingAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())