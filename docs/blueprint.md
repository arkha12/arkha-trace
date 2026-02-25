# **App Name**: ARKHA Trace

## Core Features:

- Secure User Authentication: Enable user registration, login, and session management to ensure secure access for authorized personnel.
- MTC Document Upload: Provide a user interface for uploading Mill Test Certificates (MTCs) to Firebase Storage, which initiates the AI analysis workflow.
- AI-Powered Certificate Analysis Tool: Utilize the 'gemini-1.5-flash' model to extract Heat Number and chemical analysis (C, Mn, P, S) from MTCs, then compare against ASTM A36 standards to determine compliance.
- Compliance Report Display: Present the extracted MTC data, the compliance status (approved/rejected), and the detailed reason for the verdict in a user-friendly report format.
- Manual Review Savings Dashboard: Display a dashboard showcasing the cumulative time savings (20 minutes per processed document) retrieved from the 'audit_logs' collection in Firestore.
- Audit Log Viewing: Allow authorized users to view a list of all processed MTCs, including their analysis status and calculated time savings, stored in Firestore.

## Style Guidelines:

- Color scheme: A sophisticated dark theme inspired by industrial materials and precision engineering.
- Primary color: Deep indigo (#526AE0) to convey professionalism and technological advancement.
- Background color: A subtle, dark blue-grey (#21222C) providing a solid foundation for content.
- Accent color: Vibrant aquamarine (#7EFADE) for highlighting key information, calls to action, and indicators of AI activity.
- Headlines and body font: 'Inter' (sans-serif) for its modern, clear, and objective readability across all text elements.
- Use minimalist and sharp vector icons that clearly represent document actions, data analysis, and compliance states.
- Clean, spacious, and modular layout with a strong emphasis on clear data presentation and intuitive navigation. Optimized for desktop environments typical of operational control.
- Subtle, fast animations and transitions to provide feedback during document uploads, processing status updates, and dashboard interactions, enhancing user experience without distraction.