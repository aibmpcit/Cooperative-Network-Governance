Create a modern, secure, scalable, and responsive web-based management system called BMPC CNAG (Cooperative Network and Governance). The system is designed to manage officers’ information, leadership history, committee assignments, governance records, and training records from past to present.

Use:

Backend Database: MySQL
Architecture: Modular and role-based
Authentication: Username or Email + Password login
Soft delete functionality with restore option for Super Admin only
Audit trail logging for all major actions
Historical tracking of officer positions and committees
SYSTEM OVERVIEW

The BMPC CNAG system serves as a centralized governance and officer management platform for the cooperative. It should maintain complete records of officers, their terms, committee history, training participation, and governance-related information across different periods.

The system must support:

Officer lifecycle management
Historical leadership tracking
Training and seminar management
User role and permission management
Reference data maintenance
Audit trail monitoring
USER ROLES AND ACCESS
1. Super Admin

Full system access.

Accessible Modules:
Dashboard
Officers Module
Trainings Module
User Management
Reference Data
Audit Trail Logs
Permissions:
Create, Read, Update, Soft Delete, Restore all records
Manage users and roles
Restore deleted officers/trainings
Manage all reference data
View all audit logs
2. Board Secretary
Accessible Modules:
Dashboard
Officers Module
Reference Data
Permissions:
Full CRUD access to officers
View officer history
Manage governance-related records
Cannot access User Management
Cannot access Audit Trail
Cannot restore deleted records
3. HR Development Specialist
Accessible Modules:
Dashboard (training-related analytics only)
Trainings Module
Permissions:
Full CRUD access to trainings
Manage seminar attendance
Cannot access officer management
Cannot access user management
Cannot restore deleted records
AUTHENTICATION SYSTEM

Create a secure login system with:

Login using Username OR Email
Password hashing
Session management
Role-based access control
Remember me functionality (optional)
Account active/inactive validation
DASHBOARD MODULE
Super Admin Dashboard

Display:

Total Officers
Active Officers
Inactive Officers
Upcoming Trainings
Completed Trainings
Officers per Committee
Officers per Position
Historical Officers Count
Recent Activities
Audit Trail Summary
Board Secretary Dashboard

Display:

Officer statistics
Current committees
Position distribution
Leadership history overview
HR Development Specialist Dashboard

Display:

Upcoming trainings
Completed trainings
Training participation analytics
Attendance reports
OFFICERS MODULE

This module manages all officer records from past to present.

Required Officer Information
Personal Information
Last Name
First Name
Middle Name
Date of Birth
Civil Status
Address
Photo
Family Information
Spouse
Dependents
Dependent Name
Relationship
Organizational Information
Branch of Origin (from Reference Data)
Position (from Reference Data)
Committee (from Reference Data)
Unit
Role
Term Start
Term End
Employment Details
Educational Information
Educational Attainment
Related Seminars
Related Trainings
Status Information
Active / Inactive
If inactive:
End of Term (required)
Reason for Inactive Status (required)
OFFICER HISTORY TRACKING

The system must maintain complete historical records of officers.

Examples:

Historical list of Audit Committee Secretaries
Historical list of Board Chairpersons
Historical committee memberships

Requirements:

Preserve previous terms
Preserve previous positions
Preserve previous committees
Allow filtering by:
Committee
Position
Term
Status
Branch

The history should remain accessible even after officers become inactive.

TRAININGS MODULE

Manage past, current, and future training records.

Training Details
Topic
Description
Venue
Training Date
Training Type
Face-to-Face (F2F)
Virtual
Organizer
Resource Speaker
Status
Upcoming
Completed
Cancelled
Attendance Management
List of officers who attended
Attendance tracking
Certificate attachment support (optional)
Additional Requirements
Soft delete only
Restore functionality for Super Admin
Search and filtering features
USER MANAGEMENT MODULE

Accessible only by Super Admin.

User Information
Full Name
Username
Email
Password
Role
Status (Active/Inactive)
Features
Create users
Edit users
Deactivate users
Reset passwords
Role assignment
REFERENCE DATA MODULE

Centralized management of reusable dropdown data.

Reference Tables
Positions
Committees
Branches
Units
Roles
Educational Attainment
Civil Status
Training Types

Features:

Add/Edit/Delete reference values
Prevent duplicate entries
Active/Inactive reference records
AUDIT TRAIL MODULE

Track all important system activities.

Log Information
User
Action Type
Module
Description
Date and Time
Tracked Actions
Login/Logout
Create
Update
Delete
Restore
Status Changes
SOFT DELETE REQUIREMENTS

All deletions must be soft delete only.

Rules
Deleted records are not permanently removed from database
Only Super Admin can restore deleted records
Deleted records should not appear in normal listings
Maintain deletion history

Suggested database fields:

deleted_at
deleted_by
restored_at
restored_by
SEARCH, FILTER, AND REPORTS

Include advanced filtering and search capabilities.

Officer Filters
Position
Committee
Branch
Active/Inactive
Term
Unit
Training Filters
Date
Venue
Type
Attendance
Reports

Generate printable/exportable reports:

Officers List
Historical Officers
Committee History
Training Attendance
Active vs Inactive Officers

Export options:

PDF
Excel
CSV
DATABASE DESIGN REQUIREMENTS (MYSQL)

Suggested tables:

users
roles
officers
officer_terms
committees
positions
branches
trainings
training_attendees
dependents
educational_attainment
audit_logs
reference_data

Use:

Foreign key constraints
Proper normalization
Soft delete fields
Timestamp tracking
UI/UX REQUIREMENTS

Design a clean and professional admin dashboard with:

Responsive layout
Sidebar navigation
Dashboard cards
Data tables with pagination
Search and filters
Modal forms
Role-based menu visibility

Color theme:

Professional cooperative/governance style
Clean and modern interface
SECURITY REQUIREMENTS

Implement:

Password hashing
Form validation
SQL injection prevention
CSRF protection
Role-based middleware
Session timeout
Secure authentication
SAMPLE ACCOUNTS
Super Admin
Username: superadmin
Email: superadmin@bmpccnag.com
Password: password
Board Secretary
Username: boardsec
Email: boardsecretary@bmpccnag.com
Password: password
HR Development Specialist
Username: hrdev
Email: hr@bmpccnag.com
Password: password
ADDITIONAL SYSTEM REQUIREMENTS
Maintain complete officer history permanently
Ensure inactive officers still appear in historical records
Require reason and end-of-term when setting officer inactive
Allow future scheduling of trainings
Ensure role-based module restrictions
System should be scalable for future enhancements
Super Admin can restore all soft deleted records
Board Secretary and HR Development Specialist cannot restore deleted records
EXPECTED OUTPUT OF THE SYSTEM

The BMPC CNAG system should function as a centralized governance and officer management platform capable of preserving institutional leadership history, managing training development, and improving administrative efficiency within the cooperative organization