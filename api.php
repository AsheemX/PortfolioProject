<?php
require_once 'auth.php';
require_once 'config.php';

class API {
    private $db;
    private $conn;

    public function __construct() {
        $this->db = new Database();
        $this->conn = $this->db->getConnection();
    }

    // تسجيل الدخول - محدث لدعم إيقاف كلمة المرور الافتراضية بعد التغيير
    public function login($username, $password) {
        try {
            if ($username === '' || $password === '') {
                return ['success' => false, 'message' => 'أدخل اسم المستخدم وكلمة المرور'];
            }
            $stmt = $this->conn->prepare("SELECT id, username, password_hash, role FROM admin_users WHERE username = :username LIMIT 1");
            $stmt->execute([':username' => $username]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$user || empty($user['password_hash']) || !password_verify($password, $user['password_hash'])) {
                return ['success' => false, 'message' => 'اسم المستخدم أو كلمة المرور غير صحيحة'];
            }
            session_regenerate_id(true);
            $_SESSION['admin_id'] = (int)$user['id'];
            $_SESSION['admin_username'] = $user['username'];
            $_SESSION['admin_role'] = $user['role'] ?: 'editor';
            $loginUpdate=$this->conn->prepare('UPDATE admin_users SET last_login_at=NOW() WHERE id=?'); $loginUpdate->execute([(int)$user['id']]);
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
            return ['success' => true, 'message' => 'تم الدخول بنجاح', 'username' => $user['username'], 'role' => ($user['role'] ?: 'editor'), 'csrf_token' => $_SESSION['csrf_token']];
        } catch (Exception $e) {
            error_log('Login error: ' . $e->getMessage());
            return ['success' => false, 'message' => 'تعذر تسجيل الدخول حالياً'];
        }
    }

    // الحصول على جميع المشاريع
    public function getProjects($category = null) {
        try {
            $query = "SELECT p.*, u.username AS creator_name FROM projects p LEFT JOIN admin_users u ON u.id=p.created_by_id";
            
            if ($category && $category !== 'all') {
                $query .= " WHERE p.category = :category";
            }
            
            $query .= " ORDER BY p.created_at DESC";
            
            $stmt = $this->conn->prepare($query);
            
            if ($category && $category !== 'all') {
                $stmt->bindParam(":category", $category);
            }
            
            $stmt->execute();
            $projects = $stmt->fetchAll(PDO::FETCH_ASSOC);
            // إرجاع رابط صورة مطلقًا من جذر الموقع؛ حتى تعمل الصور في أي صفحة/متصفح/جلسة.
            $normalizeImageUrl = static function ($value) {
                $value = trim((string)$value);
                if ($value === '') return '';
                if (preg_match('~^(https?:)?//~i', $value) || str_starts_with($value, 'data:')) return $value;
                $value = str_replace('\\', '/', $value);
                // استخرج المسار ابتداءً من uploads حتى لو كان السجل القديم يحوي مسار المشروع أو مسارًا مطلقًا.
                if (preg_match('~(?:^|/)uploads/(.+)$~i', $value, $m)) {
                    $relative = 'uploads/' . ltrim($m[1], '/');
                    $base = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));
                    $base = ($base === '/' || $base === '.') ? '' : rtrim($base, '/');
                    return $base . '/' . implode('/', array_map('rawurlencode', explode('/', $relative)));
                }
                if (str_starts_with($value, '/')) return $value;
                $base = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));
                $base = ($base === '/' || $base === '.') ? '' : rtrim($base, '/');
                return $base . '/' . implode('/', array_map('rawurlencode', explode('/', ltrim($value, './'))));
            };
            foreach ($projects as &$project) {
                $project['image_url'] = $normalizeImageUrl($project['image_url'] ?? '');
                $iq = $this->conn->prepare("SELECT id,image_url FROM project_images WHERE project_id=? ORDER BY id");
                $iq->execute([$project['id']]);
                $project['gallery'] = $iq->fetchAll(PDO::FETCH_ASSOC);
                foreach ($project['gallery'] as &$galleryImage) $galleryImage['image_url'] = $normalizeImageUrl($galleryImage['image_url'] ?? '');
                unset($galleryImage);
            }
            unset($project);
            // إضافة للتصحيح - طباعة المشاريع في سجل الأخطاء
            error_log("Projects retrieved: " . json_encode($projects));
            error_log("Filter category: " . $category);
            return [
                'success' => true,
                'data' => $projects,
                'count' => count($projects)
            ];
        } catch (Exception $e) {
            return [
                'success' => false, 
                'message' => $e->getMessage(),
                'data' => [],
                'count' => 0
            ];
        }
    }

    // إضافة مشروع جديد
    public function addProject($data) {
        try {

            // تسجيل جميع البيانات الواردة للتصحيح
            error_log("📥 بيانات المشروع الواردة: " . json_encode($data));

            // التحقق من البيانات المطلوبة
            if (empty($data['title']) || empty($data['category']) || empty($data['image_url'])) {
                return [
                    'success' => false, 
                    'message' => 'جميع الحقول المطلوبة يجب ملؤها (العنوان، التصنيف، الصورة)'
                ];
            }

            error_log("✅ جميع الحقول المطلوبة موجودة");
        
            // التحقق من القيم الفعلية
            error_log("🔍 قيمة التصنيف: " . $data['category']);
            error_log("🔍 قيمة العنوان: " . $data['title']);
            error_log("🔍 رابط الصورة: " . $data['image_url']);

            $query = "INSERT INTO projects 
                     (title, category, description, image_url, location, duration, created_by_id) 
                     VALUES 
                     (:title, :category, :description, :image_url, :location, :duration, :creator)";
            
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":title", $data['title']);
            $stmt->bindParam(":category", $data['category']);
            $stmt->bindParam(":description", $data['description']);
            $stmt->bindParam(":image_url", $data['image_url']);
            $stmt->bindParam(":location", $data['location']);
            $stmt->bindParam(":duration", $data['duration']);
            $creator=(int)($_SESSION['admin_id']??0); $stmt->bindParam(":creator", $creator);

            if ($stmt->execute()) {
                $projectId = $this->conn->lastInsertId();
                error_log("✅ تم إضافة المشروع بنجاح - ID: " . $projectId);
                
                // التحقق من الإضافة بالاستعلام عن المشروع المضاف
                $checkQuery = "SELECT * FROM projects WHERE id = :id";
                $checkStmt = $this->conn->prepare($checkQuery);
                $checkStmt->bindParam(":id", $projectId);
                $checkStmt->execute();
                $addedProject = $checkStmt->fetch(PDO::FETCH_ASSOC);
                
                error_log("🔍 المشروع المضاف: " . json_encode($addedProject));
                
                return [
                    'success' => true,
                    'message' => 'تم إضافة المشروع بنجاح',
                    'project_id' => $projectId
                ];
            } else {
                $errorInfo = $stmt->errorInfo();
                error_log("❌ فشل في تنفيذ الاستعلام: " . json_encode($errorInfo));
                return [
                    'success' => false, 
                    'message' => 'فشل في إضافة المشروع: ' . $errorInfo[2]
                ];
            }
        } catch (Exception $e) {
            error_log("Add project error: " . $e->getMessage());
            return [
                'success' => false, 
                'message' => 'خطأ في النظام: ' . $e->getMessage()
            ];
        }
    }

    // حذف مشروع
    public function deleteProject($id) {
        try {
            // الحصول على رابط الصورة أولاً لحذفها
            $query = "SELECT image_url FROM projects WHERE id = :id";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":id", $id);
            $stmt->execute();
            $project = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$project) {
                return ['success' => false, 'message' => 'المشروع غير موجود'];
            }

            // حذف المشروع من قاعدة البيانات
            $query = "DELETE FROM projects WHERE id = :id";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":id", $id);

            if ($stmt->execute()) {
                // حذف الصورة من المجلد إذا كانت محلية
                if ($project['image_url'] && file_exists($project['image_url'])) {
                    unlink($project['image_url']);
                }
                return ['success' => true, 'message' => 'تم حذف المشروع بنجاح'];
            } else {
                return ['success' => false, 'message' => 'فشل في حذف المشروع'];
            }
        } catch (Exception $e) {
            error_log("Delete project error: " . $e->getMessage());
            return [
                'success' => false, 
                'message' => 'خطأ في النظام: ' . $e->getMessage()
            ];
        }
    }

    // الحصول على جميع المستخدمين
    public function getUsers() {
        try {
            $query = "SELECT id, username, role, avatar_url, created_at, last_login_at FROM admin_users ORDER BY created_at DESC";
            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

            return [
                'success' => true,
                'data' => $users,
                'count' => count($users)
            ];
        } catch (Exception $e) {
            return [
                'success' => false, 
                'message' => $e->getMessage(),
                'data' => [],
                'count' => 0
            ];
        }
    }

    // إضافة مستخدم جديد
    public function addUser($username, $password, $role = 'editor', $avatarUrl = null) {
        try {
            // التحقق من البيانات
            if (empty($username) || empty($password) || !in_array($role, ['admin','editor'], true)) {
                return ['success' => false, 'message' => 'اسم المستخدم وكلمة المرور مطلوبان'];
            }

            // التحقق من عدم وجود مستخدم بنفس الاسم
            $checkQuery = "SELECT id FROM admin_users WHERE username = :username";
            $checkStmt = $this->conn->prepare($checkQuery);
            $checkStmt->bindParam(":username", $username);
            $checkStmt->execute();

            if ($checkStmt->rowCount() > 0) {
                return ['success' => false, 'message' => 'اسم المستخدم موجود مسبقاً'];
            }

            // تشفير كلمة المرور
            $passwordHash = password_hash($password, PASSWORD_DEFAULT);

            // إضافة المستخدم
            $query = "INSERT INTO admin_users (username, password_hash, role, avatar_url) VALUES (:username, :password_hash, :role, :avatar_url)";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":username", $username);
            $stmt->bindParam(":password_hash", $passwordHash);
            $stmt->bindParam(":role", $role);
            $stmt->bindParam(":avatar_url", $avatarUrl);

            if ($stmt->execute()) {
                return [
                    'success' => true,
                    'message' => 'تم إضافة المستخدم بنجاح',
                    'user_id' => $this->conn->lastInsertId()
                ];
            } else {
                return ['success' => false, 'message' => 'فشل في إضافة المستخدم'];
            }
        } catch (Exception $e) {
            error_log("Add user error: " . $e->getMessage());
            return [
                'success' => false, 
                'message' => 'خطأ في النظام: ' . $e->getMessage()
            ];
        }
    }

    // تغيير كلمة المرور
    public function changePassword($username, $currentPassword, $newPassword) {
        try {
            // التحقق من البيانات
            if (empty($username) || empty($currentPassword) || empty($newPassword)) {
                return ['success' => false, 'message' => 'جميع الحقول مطلوبة'];
            }

            // التحقق من وجود المستخدم
            $query = "SELECT password_hash FROM admin_users WHERE username = :username";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":username", $username);
            $stmt->execute();

            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$user) {
                return ['success' => false, 'message' => 'المستخدم غير موجود'];
            }

            // التحقق من كلمة المرور الحالية
            $isCurrentPasswordValid = false;
            
            if (!empty($user['password_hash']) && password_verify($currentPassword, $user['password_hash'])) {
                $isCurrentPasswordValid = true;
            }

            if (!$isCurrentPasswordValid) {
                return ['success' => false, 'message' => 'كلمة المرور الحالية غير صحيحة'];
            }

            // تحديث كلمة المرور
            $newPasswordHash = password_hash($newPassword, PASSWORD_DEFAULT);
            $updateQuery = "UPDATE admin_users SET password_hash = :password_hash WHERE username = :username";
            $updateStmt = $this->conn->prepare($updateQuery);
            $updateStmt->bindParam(":password_hash", $newPasswordHash);
            $updateStmt->bindParam(":username", $username);

            if ($updateStmt->execute()) {
                return ['success' => true, 'message' => 'تم تغيير كلمة المرور بنجاح'];
            } else {
                return ['success' => false, 'message' => 'فشل في تغيير كلمة المرور'];
            }
        } catch (Exception $e) {
            error_log("Change password error: " . $e->getMessage());
            return [
                'success' => false, 
                'message' => 'خطأ في النظام: ' . $e->getMessage()
            ];
        }
    }

    // إعادة تعيين كلمة المرور
    public function resetPassword($username) {
        try {
            // التحقق من البيانات
            if (empty($username)) {
                return ['success' => false, 'message' => 'اسم المستخدم مطلوب'];
            }

            // التحقق من وجود المستخدم
            $query = "SELECT id FROM admin_users WHERE username = :username";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":username", $username);
            $stmt->execute();

            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$user) {
                return ['success' => false, 'message' => 'المستخدم غير موجود'];
            }

            // إعادة تعيين كلمة المرور إلى 123456
            $defaultPassword = '123456';
            $passwordHash = password_hash($defaultPassword, PASSWORD_DEFAULT);

            $updateQuery = "UPDATE admin_users SET password_hash = :password_hash WHERE username = :username";
            $updateStmt = $this->conn->prepare($updateQuery);
            $updateStmt->bindParam(":password_hash", $passwordHash);
            $updateStmt->bindParam(":username", $username);

            if ($updateStmt->execute()) {
                return ['success' => true, 'message' => 'تم إعادة تعيين كلمة المرور إلى 123456'];
            } else {
                return ['success' => false, 'message' => 'فشل في إعادة تعيين كلمة المرور'];
            }
        } catch (Exception $e) {
            error_log("Reset password error: " . $e->getMessage());
            return [
                'success' => false, 
                'message' => 'خطأ في النظام: ' . $e->getMessage()
            ];
        }
    }

    // حذف مستخدم
    public function deleteUser($id) {
        try {
            // التحقق من البيانات
            if (empty($id)) {
                return ['success' => false, 'message' => 'معرف المستخدم مطلوب'];
            }

            // منع حذف المستخدم admin
            $checkQuery = "SELECT username FROM admin_users WHERE id = :id";
            $checkStmt = $this->conn->prepare($checkQuery);
            $checkStmt->bindParam(":id", $id);
            $checkStmt->execute();
            $user = $checkStmt->fetch(PDO::FETCH_ASSOC);

            if ($user && $user['username'] === 'admin') {
                return ['success' => false, 'message' => 'لا يمكن حذف المستخدم admin'];
            }

            // حذف المستخدم
            $query = "DELETE FROM admin_users WHERE id = :id";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(":id", $id);

            if ($stmt->execute()) {
                return ['success' => true, 'message' => 'تم حذف المستخدم بنجاح'];
            } else {
                return ['success' => false, 'message' => 'فشل في حذف المستخدم'];
            }
        } catch (Exception $e) {
            error_log("Delete user error: " . $e->getMessage());
            return [
                'success' => false, 
                'message' => 'خطأ في النظام: ' . $e->getMessage()
            ];
        }
    }


}

// معالجة الطلبات مع تصحيح الأخطاء
$api = new API();
// ترقيات قاعدة البيانات تلقائياً مع الحفاظ على البيانات الحالية.
$pdo = (new Database())->getConnection();
function ensureColumn(PDO $pdo, string $table, string $column, string $definition): void {
    $q=$pdo->prepare("SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?");
    $q->execute([$table,$column]); if (!(int)$q->fetchColumn()) $pdo->exec("ALTER TABLE `$table` ADD COLUMN `$column` $definition");
}
ensureColumn($pdo,'admin_users','role',"VARCHAR(20) NOT NULL DEFAULT 'editor'");
// عالج القيم الفارغة فقط. لا تُعدّل الأدوار الصحيحة تلقائيًا عند كل طلب.
$pdo->exec("UPDATE admin_users SET role='editor' WHERE role IS NULL OR TRIM(role)=''");
ensureColumn($pdo,'admin_users','last_login_at','DATETIME NULL');
ensureColumn($pdo,'admin_users','avatar_url','VARCHAR(500) NULL');
ensureColumn($pdo,'projects','created_by_id','INT NULL');
$pdo->exec("CREATE TABLE IF NOT EXISTS project_images (id INT AUTO_INCREMENT PRIMARY KEY, project_id INT NOT NULL, image_url VARCHAR(500) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(project_id), CONSTRAINT fk_project_images_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
function database_user_role(PDO $pdo, int $userId): ?string {
    $q = $pdo->prepare('SELECT role FROM admin_users WHERE id=? LIMIT 1');
    $q->execute([$userId]);
    $role = $q->fetchColumn();
    return in_array($role, ['admin', 'editor'], true) ? $role : null;
}
function require_role(array $roles): void {
    require_admin();
    global $pdo;
    $role = database_user_role($pdo, (int)$_SESSION['admin_id']);
    if ($role === null) json_response(['success'=>false,'message'=>'الحساب غير موجود أو نوعه غير صالح'],403);
    // قاعدة البيانات هي المرجع النهائي للدور، وليس قيمة قديمة محفوظة في الجلسة.
    $_SESSION['admin_role'] = $role;
    if (!in_array($role, $roles, true)) json_response(['success'=>false,'message'=>'ليس لديك صلاحية لتنفيذ هذا الإجراء'],403);
}
function feature_upload(array $file): string {
    if (($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK || ($file['size']??0)>10*1024*1024) throw new RuntimeException('ملف الصورة غير صالح أو يتجاوز 10MB');
    $mime=(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']); $ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','image/gif'=>'gif'][$mime]??null;
    if(!$ext || !getimagesize($file['tmp_name'])) throw new RuntimeException('يسمح فقط بملفات الصور JPG وPNG وWEBP وGIF');
    $uploadDir = __DIR__ . DIRECTORY_SEPARATOR . 'uploads'; if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) throw new RuntimeException('تعذر إنشاء مجلد الصور'); $name=bin2hex(random_bytes(12)).'.'.$ext; if(!move_uploaded_file($file['tmp_name'], $uploadDir . DIRECTORY_SEPARATOR . $name)) throw new RuntimeException('تعذر حفظ الصورة'); return 'uploads/'.$name;
}



$method = $_SERVER['REQUEST_METHOD'];
// واجهات الميزات الإضافية
if ($method === 'GET' && ($_GET['action'] ?? '') === 'dashboard_stats') {
 require_admin();
 $stats=['projects'=>(int)$pdo->query('SELECT COUNT(*) FROM projects')->fetchColumn(),'users'=>(int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn(),'categories'=>$pdo->query('SELECT category,COUNT(*) total FROM projects GROUP BY category')->fetchAll(),'latest'=>$pdo->query('SELECT p.id,p.title,p.category,p.image_url,p.created_at,u.username creator FROM projects p LEFT JOIN admin_users u ON u.id=p.created_by_id ORDER BY p.created_at DESC LIMIT 5')->fetchAll()];
 json_response(['success'=>true,'data'=>$stats]);
}
if ($method === 'GET' && ($_GET['action'] ?? '') === 'signup_status') json_response(['success'=>true,'registration_open'=>(int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn()===0]);
if ($method === 'POST' && ($_POST['action'] ?? '') === 'first_admin_signup') {
 if ((int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn()>0) json_response(['success'=>false,'message'=>'تم إغلاق التسجيل بعد إنشاء أول مدير'],403);
 $u=trim($_POST['username']??''); $pw=$_POST['password']??''; if(strlen($u)<3||strlen($pw)<10) json_response(['success'=>false,'message'=>'اسم المستخدم 3 أحرف على الأقل وكلمة المرور 10 أحرف على الأقل'],422);
 $st=$pdo->prepare("INSERT INTO admin_users(username,password_hash,role) VALUES(?,?,'admin')"); $st->execute([$u,password_hash($pw,PASSWORD_DEFAULT)]); session_regenerate_id(true); $_SESSION['admin_id']=(int)$pdo->lastInsertId(); $_SESSION['admin_username']=$u; $_SESSION['admin_role']='admin'; $_SESSION['csrf_token']=bin2hex(random_bytes(32)); json_response(['success'=>true,'id'=>$_SESSION['admin_id'],'username'=>$u,'role'=>'admin','csrf_token'=>$_SESSION['csrf_token']]);
}
if ($method === 'POST' && in_array($_POST['action']??'', ['update_project','add_project_images','delete_project_image','update_user_role'],true)) {
 require_role(in_array($_POST['action'],['update_user_role'],true)?['admin']:['admin','editor']); require_csrf(); $act=$_POST['action'];
 try {
  if($act==='update_project') { $id=(int)($_POST['id']??0); $st=$pdo->prepare('SELECT image_url FROM projects WHERE id=?');$st->execute([$id]);$old=$st->fetchColumn();if(!$old)throw new RuntimeException('المشروع غير موجود');$img=$old;if(!empty($_FILES['image']['name']))$img=feature_upload($_FILES['image']);$q=$pdo->prepare('UPDATE projects SET title=?,category=?,description=?,location=?,duration=?,image_url=?,updated_at=NOW() WHERE id=?');$q->execute([trim($_POST['title']??''),$_POST['category']??'',$_POST['description']??'',$_POST['location']??'',$_POST['duration']??'',$img,$id]);if($img!==$old && str_starts_with($old,'uploads/') && is_file($old))@unlink($old);json_response(['success'=>true,'message'=>'تم تحديث المشروع']); }
  if($act==='add_project_images') { $id=(int)($_POST['project_id']??0);$q=$pdo->prepare('SELECT id FROM projects WHERE id=?');$q->execute([$id]);if(!$q->fetch())throw new RuntimeException('المشروع غير موجود');$saved=[];foreach($_FILES['images']['tmp_name']??[] as $i=>$tmp){$f=['tmp_name'=>$tmp,'error'=>$_FILES['images']['error'][$i],'size'=>$_FILES['images']['size'][$i]];$url=feature_upload($f);$pdo->prepare('INSERT INTO project_images(project_id,image_url) VALUES(?,?)')->execute([$id,$url]);$saved[]=$url;}json_response(['success'=>true,'images'=>$saved]); }
  if($act==='delete_project_image') { $id=(int)($_POST['id']??0);$q=$pdo->prepare('SELECT image_url FROM project_images WHERE id=?');$q->execute([$id]);$url=$q->fetchColumn();if(!$url)throw new RuntimeException('الصورة غير موجودة');$pdo->prepare('DELETE FROM project_images WHERE id=?')->execute([$id]);if(str_starts_with($url,'uploads/')&&is_file($url))@unlink($url);json_response(['success'=>true]); }
  if($act==='update_user_role') { $id=(int)($_POST['id']??0);if($id===(int)$_SESSION['admin_id'])throw new RuntimeException('لا يمكن تغيير دور حسابك الحالي');$role=$_POST['role']??'';if(!in_array($role,['admin','editor'],true))throw new RuntimeException('الدور غير صالح');$pdo->prepare('UPDATE admin_users SET role=? WHERE id=?')->execute([$role,$id]);json_response(['success'=>true]); }
 } catch(Throwable $e){json_response(['success'=>false,'message'=>$e->getMessage()],400);}
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($method === 'GET') {
    $action = $_GET['action'] ?? '';
    if ($action === 'get_projects') {
        // قائمة المشاريع عامة للزوار، وتُستخدم أيضاً داخل لوحة الإدارة.
        $category = $_GET['category'] ?? 'all';
        echo json_encode($api->getProjects($category), JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($action === 'auth_status') {
        $authenticated = is_admin_authenticated();
        $dbUser = null;
        if ($authenticated) {
            $q = $pdo->prepare('SELECT id, username, role, avatar_url FROM admin_users WHERE id=? LIMIT 1');
            $q->execute([(int)$_SESSION['admin_id']]);
            $dbUser = $q->fetch(PDO::FETCH_ASSOC) ?: null;
            if (!$dbUser) { $_SESSION = []; $authenticated = false; }
            else {
                // اقرأ الدور الحالي من قاعدة البيانات في كل طلب، ولا تعتمد على قيمة الجلسة القديمة.
                $dbRole = in_array($dbUser['role'], ['admin','editor'], true) ? $dbUser['role'] : null;
                if ($dbRole === null) { $_SESSION = []; $authenticated = false; $dbUser = null; }
                else { $_SESSION['admin_role'] = $dbRole; }
            }
        }
        json_response([
            'success' => true,
            'authenticated' => $authenticated,
            'username' => $dbUser['username'] ?? null,
            'id' => $dbUser['id'] ?? null,
            'role' => $dbUser['role'] ?? null,
            'avatar_url' => $dbUser['avatar_url'] ?? null,
            'csrf_token' => $_SESSION['csrf_token'] ?? null
        ]);
    }
    if ($action === 'get_users') {
        require_role(['admin']);
        echo json_encode($api->getUsers(), JSON_UNESCAPED_UNICODE);
        exit;
    }
    json_response(['success' => false, 'message' => 'الإجراء غير معروف'], 400);
}

if ($method === 'POST') {
    $action = $_POST['action'] ?? '';
    if ($action === 'login') {
        $result = $api->login(trim($_POST['username'] ?? ''), $_POST['password'] ?? '');
        if (!empty($result['success'])) {
            // خيار تذكرني يمدد عمر ملف تعريف الجلسة دون تخزين كلمة المرور في المتصفح.
            $cookie = session_get_cookie_params();
            $remember = (($_POST['remember_me'] ?? '') === '1');
            $cookieOptions = [
                'expires' => $remember ? time() + (30 * 24 * 60 * 60) : 0,
                'path' => $cookie['path'] ?: '/',
                'secure' => (bool)$cookie['secure'],
                'httponly' => true,
                'samesite' => 'Strict'
            ];
            if (!empty($cookie['domain'])) $cookieOptions['domain'] = $cookie['domain'];
            setcookie(session_name(), session_id(), $cookieOptions);
        }
        json_response($result, !empty($result['success']) ? 200 : 401);
    }
    if ($action === 'logout') {
        require_admin();
        require_csrf();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', $params['secure'], $params['httponly']);
        }
        session_destroy();
        json_response(['success' => true, 'message' => 'تم تسجيل الخروج']);
    }

    require_admin();
    require_csrf();
    switch ($action) {
        case 'add_project':
            $data = [
                'title' => trim($_POST['title'] ?? ''), 'category' => $_POST['category'] ?? '',
                'description' => $_POST['description'] ?? '', 'image_url' => $_POST['image_url'] ?? '',
                'location' => $_POST['location'] ?? '', 'duration' => $_POST['duration'] ?? ''
            ];
            $result = $api->addProject($data);
            if (!empty($result['success']) && !empty($_FILES['gallery_images']['name'][0])) {
                $pid=(int)$result['project_id'];
                foreach ($_FILES['gallery_images']['tmp_name'] as $i=>$tmp) {
                    if (($_FILES['gallery_images']['error'][$i] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) continue;
                    $url=feature_upload(['tmp_name'=>$tmp,'error'=>$_FILES['gallery_images']['error'][$i],'size'=>$_FILES['gallery_images']['size'][$i]]);
                    $pdo->prepare('INSERT INTO project_images(project_id,image_url) VALUES(?,?)')->execute([$pid,$url]);
                }
            }
            break;
        case 'delete_project': $result = $api->deleteProject($_POST['id'] ?? ''); break;
        case 'add_user': require_role(['admin']); $role=$_POST['role']??'editor'; $avatar=null; if(!empty($_FILES['avatar']['name'])) $avatar=feature_upload($_FILES['avatar']); $result = $api->addUser(trim($_POST['username'] ?? ''), $_POST['password'] ?? '', $role, $avatar); break;
        case 'change_password':
            // لا يسمح بتغيير كلمة مرور مستخدم آخر عبر تمرير اسم مستخدم مختلف.
            $result = $api->changePassword($_SESSION['admin_username'], $_POST['current_password'] ?? '', $_POST['new_password'] ?? '');
            break;
        case 'reset_password': require_role(['admin']);
            // إعادة التعيين متاحة للمسؤول المصادق فقط، وتقتصر على الحساب المحدد.
            $result = $api->resetPassword($_POST['username'] ?? ''); break;
        case 'delete_user': require_role(['admin']); $target=(int)($_POST['id']??0); if($target===(int)$_SESSION['admin_id']) json_response(['success'=>false,'message'=>'لا يمكنك حذف حسابك الحالي'],400); $rq=$pdo->prepare('SELECT role FROM admin_users WHERE id=?');$rq->execute([$target]);if($rq->fetchColumn()==='admin' && (int)$pdo->query("SELECT COUNT(*) FROM admin_users WHERE role='admin'")->fetchColumn()<=1) json_response(['success'=>false,'message'=>'لا يمكن حذف آخر مدير في النظام'],400); $result = $api->deleteUser($target); break;
        default: json_response(['success' => false, 'message' => 'الإجراء غير معروف'], 400);
    }
    json_response($result, !empty($result['success']) ? 200 : 400);
}

json_response(['success' => false, 'message' => 'طريقة الطلب غير مدعومة'], 405);
?>
