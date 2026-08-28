MOVIE EXPLORER — HOW TO USE THIS ORGANIZED VERSION
=======================================================

THE ORIGINAL WORKING PROJECT HAS NOT BEEN RESTRUCTURED.
Only presentation/access/reference helper files were added.

1) TO OPEN THE FULL PROJECT
---------------------------
Double-click:
OPEN_FULL_PROJECT_WINDOWS.bat

This starts/reuses the Node.js server and opens:
http://localhost:3000

2) TO OPEN A PARTICULAR INTERFACE DIRECTLY
------------------------------------------
Open the folder:
PROJECT_PORTIONS

Examples:
03_USER_REGISTRATION.html
04_USER_LOGIN.html
13_ADMIN_LOGIN.html
14_ADMIN_DASHBOARD.html
15_ADMIN_ADD_MOVIE.html

Double-click the desired HTML file. It opens that live interface in the browser.

3) TO SEE WHICH CODE IS FOR WHICH PORTION
-----------------------------------------
Open:
CODE_BY_FEATURE

Examples:
03_USER_REGISTRATION_CODE.txt
04_USER_LOGIN_CODE.txt
05_ADMIN_LOGIN_CODE.txt
06_PASSWORD_RESET_GMAIL_OTP_CODE.txt
17_ADMIN_ADD_EDIT_DELETE_MOVIES_CODE.txt

Each reference file tells you:
- the live route
- the actual EJS/interface file
- the backend route in server.js
- the exact relevant code
- the view code

4) VISUAL MASTER INDEX
----------------------
Double-click:
00_START_HERE.html

This gives you one page with direct links to all project portions.

NOTE
----
Because Movie Explorer uses Node.js + Express + EJS, the live interfaces need
the Node server to be running. A normal standalone HTML file cannot reproduce
login, database, admin, OTP, comments, tickets, subscriptions, etc. by itself.

For presentation, start OPEN_FULL_PROJECT_WINDOWS.bat once, then every
PROJECT_PORTIONS HTML file can be used as a direct shortcut.
