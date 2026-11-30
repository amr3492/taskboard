export const messages = {
  en: {
    appName: 'Taskboard', login: 'Log in', register: 'Create account', logout: 'Log out', name: 'Name', email: 'Email', password: 'Password',
    haveAccount: 'Already have an account?', noAccount: 'New here?', addTask: 'Add a task', placeholder: 'What needs doing?', add: 'Add',
    search: 'Search tasks', allLabels: 'All labels', allPriorities: 'All priorities', todo: 'To do', doing: 'In progress', done: 'Done',
    low: 'Low', medium: 'Medium', high: 'High', priority: 'Priority', due: 'Due date', labels: 'Labels (comma separated)', save: 'Save', cancel: 'Cancel',
    edit: 'Edit', delete: 'Delete', moveTo: 'Move to', overdue: 'Overdue', empty: 'No tasks here', theme: 'Toggle theme', language: 'Language', dropHint: 'Drag cards between columns, or use the Move menu.',
    movedTo: 'Task moved to', deleted: 'Task deleted', added: 'Task added', saved: 'Task saved',
    nav_board: 'Board', nav_calendar: 'Calendar', nav_labels: 'Labels', nav_stats: 'Stats', nav_settings: 'Settings', notes: 'Notes', details: 'Task details', back: 'Back to board', status: 'Status',
    created: 'Created', prevMonth: 'Previous month', nextMonth: 'Next month', noDue: 'Tasks without a due date', renameLabel: 'Rename', tasksCount: 'tasks', noLabels: 'No labels yet. Add labels to tasks to see them here.',
    total: 'Total tasks', completion: 'Completion', overdueCount: 'Overdue', byPriority: 'By priority', byStatus: 'By status', profile: 'Profile', changePassword: 'Change password', currentPassword: 'Current password', newPassword: 'New password (8+ characters)',
    exportData: 'Export my tasks (JSON)', notFound: 'Task not found.', profileSaved: 'Profile saved', passwordChanged: 'Password changed', labelRenamed: 'Label renamed', newName: 'New name',
    errors: { auth_required: 'Please log in again.', bad_credentials: 'Wrong email or password.', email_invalid: 'Enter a valid email.', email_taken: 'That email is already registered.',
      password_short: 'Password must be at least 8 characters.', name_required: 'Name is required.', title_required: 'Title is required.', title_long: 'Title is too long (max 120).',
      network: 'Cannot reach the server. Check your connection and try again.', server_down: 'The server is not responding right now. Try again in a minute.',
      date_invalid: 'Date is invalid.', generic: 'Something went wrong.' },
  },
  ar: {
    appName: 'لوحة المهام', login: 'تسجيل الدخول', register: 'إنشاء حساب', logout: 'تسجيل الخروج', name: 'الاسم', email: 'البريد الإلكتروني', password: 'كلمة المرور',
    haveAccount: 'لديك حساب بالفعل؟', noAccount: 'مستخدم جديد؟', addTask: 'إضافة مهمة', placeholder: 'ما الذي يجب إنجازه؟', add: 'إضافة',
    search: 'ابحث في المهام', allLabels: 'كل التصنيفات', allPriorities: 'كل الأولويات', todo: 'للتنفيذ', doing: 'قيد التنفيذ', done: 'تم',
    low: 'منخفضة', medium: 'متوسطة', high: 'عالية', priority: 'الأولوية', due: 'تاريخ الاستحقاق', labels: 'التصنيفات (مفصولة بفاصلة)', save: 'حفظ', cancel: 'إلغاء',
    edit: 'تعديل', delete: 'حذف', moveTo: 'نقل إلى', overdue: 'متأخرة', empty: 'لا توجد مهام هنا', theme: 'تبديل المظهر', language: 'اللغة', dropHint: 'اسحب البطاقات بين الأعمدة أو استخدم قائمة النقل.',
    movedTo: 'تم نقل المهمة إلى', deleted: 'تم حذف المهمة', added: 'تمت إضافة المهمة', saved: 'تم حفظ المهمة',
    nav_board: 'اللوحة', nav_calendar: 'التقويم', nav_labels: 'التصنيفات', nav_stats: 'الإحصائيات', nav_settings: 'الإعدادات', notes: 'ملاحظات', details: 'تفاصيل المهمة', back: 'العودة للوحة', status: 'الحالة',
    created: 'تاريخ الإنشاء', prevMonth: 'الشهر السابق', nextMonth: 'الشهر التالي', noDue: 'مهام بدون تاريخ استحقاق', renameLabel: 'إعادة تسمية', tasksCount: 'مهام', noLabels: 'لا توجد تصنيفات بعد. أضف تصنيفات للمهام لتظهر هنا.',
    total: 'إجمالي المهام', completion: 'نسبة الإنجاز', overdueCount: 'متأخرة', byPriority: 'حسب الأولوية', byStatus: 'حسب الحالة', profile: 'الملف الشخصي', changePassword: 'تغيير كلمة المرور', currentPassword: 'كلمة المرور الحالية', newPassword: 'كلمة المرور الجديدة (8 أحرف أو أكثر)',
    exportData: 'تصدير مهامي (JSON)', notFound: 'المهمة غير موجودة.', profileSaved: 'تم حفظ الملف الشخصي', passwordChanged: 'تم تغيير كلمة المرور', labelRenamed: 'تمت إعادة تسمية التصنيف', newName: 'الاسم الجديد',
    errors: { auth_required: 'من فضلك سجّل الدخول مرة أخرى.', bad_credentials: 'البريد أو كلمة المرور غير صحيحة.', email_invalid: 'أدخل بريدًا إلكترونيًا صحيحًا.', email_taken: 'هذا البريد مسجّل بالفعل.',
      password_short: 'يجب ألا تقل كلمة المرور عن 8 أحرف.', name_required: 'الاسم مطلوب.', title_required: 'العنوان مطلوب.', title_long: 'العنوان طويل جدًا (الحد 120).',
      network: 'تعذر الوصول إلى الخادم. تأكد من الاتصال وحاول مرة أخرى.', server_down: 'الخادم لا يستجيب الآن. حاول بعد دقيقة.',
      date_invalid: 'التاريخ غير صحيح.', generic: 'حدث خطأ ما.' },
  },
};

let lang = localStorage.getItem('lang') || (navigator.language || 'en').slice(0, 2);
if (!messages[lang]) lang = 'en';

export const getLang = () => lang;
export function setLang(l) {
  lang = messages[l] ? l : 'en';
  localStorage.setItem('lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
export const t = key => messages[lang][key] ?? messages.en[key] ?? key;
export const err = code => messages[lang].errors[code] ?? messages[lang].errors.generic;
