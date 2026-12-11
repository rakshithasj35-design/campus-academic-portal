-- ============================================================================
-- 10_triggers.sql
-- Purpose: Implement MySQL triggers for validation (SIGNAL SQLSTATE) and
--          automatic auditing into AUDIT_LOG.
-- ============================================================================

USE student_attendance_management;

DROP TRIGGER IF EXISTS trg_attendance_before_insert;
DROP TRIGGER IF EXISTS trg_attendance_before_update;
DROP TRIGGER IF EXISTS trg_marks_before_insert;
DROP TRIGGER IF EXISTS trg_marks_before_update;
DROP TRIGGER IF EXISTS trg_attendance_after_insert;
DROP TRIGGER IF EXISTS trg_marks_after_update;
DROP TRIGGER IF EXISTS trg_attendance_after_delete;

DELIMITER $$

-- 1. BEFORE INSERT on ATTENDANCE: Validate Status
CREATE TRIGGER trg_attendance_before_insert
BEFORE INSERT ON ATTENDANCE
FOR EACH ROW
BEGIN
    IF NEW.Status IS NULL OR NEW.Status NOT IN ('Present', 'Absent') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid attendance status. Allowed values are Present or Absent.';
    END IF;
END$$

-- 2. BEFORE UPDATE on ATTENDANCE: Validate Status on update as well
CREATE TRIGGER trg_attendance_before_update
BEFORE UPDATE ON ATTENDANCE
FOR EACH ROW
BEGIN
    IF NEW.Status IS NULL OR NEW.Status NOT IN ('Present', 'Absent') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid attendance status. Allowed values are Present or Absent.';
    END IF;
END$$

-- 3. BEFORE INSERT on MARKS: Validate against configurable limits in IA_SCHEME_CONFIG
CREATE TRIGGER trg_marks_before_insert
BEFORE INSERT ON MARKS
FOR EACH ROW
BEGIN
    DECLARE v_ia1_max INT DEFAULT 30;
    DECLARE v_ia2_max INT DEFAULT 30;
    DECLARE v_ia3_max INT DEFAULT 30;
    DECLARE v_asg_max INT DEFAULT 20;

    SELECT IA1_Max, IA2_Max, IA3_Max, Assignment_Max
      INTO v_ia1_max, v_ia2_max, v_ia3_max, v_asg_max
      FROM IA_SCHEME_CONFIG
     WHERE Config_ID = 1;

    IF NEW.IA1_Marks < 0 OR NEW.IA1_Marks > v_ia1_max THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'IA1_Marks exceeds configured maximum limit or is negative.';
    END IF;
    IF NEW.IA2_Marks < 0 OR NEW.IA2_Marks > v_ia2_max THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'IA2_Marks exceeds configured maximum limit or is negative.';
    END IF;
    IF NEW.IA3_Marks < 0 OR NEW.IA3_Marks > v_ia3_max THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'IA3_Marks exceeds configured maximum limit or is negative.';
    END IF;
    IF NEW.Assignment_Marks < 0 OR NEW.Assignment_Marks > v_asg_max THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Assignment_Marks exceeds configured maximum limit or is negative.';
    END IF;
END$$

-- 4. BEFORE UPDATE on MARKS: Validate updated marks against configurable limits
CREATE TRIGGER trg_marks_before_update
BEFORE UPDATE ON MARKS
FOR EACH ROW
BEGIN
    DECLARE v_ia1_max INT DEFAULT 30;
    DECLARE v_ia2_max INT DEFAULT 30;
    DECLARE v_ia3_max INT DEFAULT 30;
    DECLARE v_asg_max INT DEFAULT 20;

    SELECT IA1_Max, IA2_Max, IA3_Max, Assignment_Max
      INTO v_ia1_max, v_ia2_max, v_ia3_max, v_asg_max
      FROM IA_SCHEME_CONFIG
     WHERE Config_ID = 1;

    IF NEW.IA1_Marks < 0 OR NEW.IA1_Marks > v_ia1_max THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Updated IA1_Marks exceeds configured maximum limit or is negative.';
    END IF;
    IF NEW.IA2_Marks < 0 OR NEW.IA2_Marks > v_ia2_max THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Updated IA2_Marks exceeds configured maximum limit or is negative.';
    END IF;
    IF NEW.IA3_Marks < 0 OR NEW.IA3_Marks > v_ia3_max THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Updated IA3_Marks exceeds configured maximum limit or is negative.';
    END IF;
    IF NEW.Assignment_Marks < 0 OR NEW.Assignment_Marks > v_asg_max THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Updated Assignment_Marks exceeds configured maximum limit or is negative.';
    END IF;
END$$

-- 5. AFTER INSERT on ATTENDANCE: Log insert in AUDIT_LOG
CREATE TRIGGER trg_attendance_after_insert
AFTER INSERT ON ATTENDANCE
FOR EACH ROW
BEGIN
    INSERT INTO AUDIT_LOG (Action_Type, Table_Name, Record_ID, Old_Value, New_Value, Action_By)
    VALUES (
        'INSERT',
        'ATTENDANCE',
        CONCAT('Student=', NEW.Student_ID, ',Course=', NEW.Course_ID, ',Date=', NEW.Attendance_Date),
        NULL,
        CONCAT('Status=', NEW.Status),
        COALESCE(@app_user, USER())
    );
END$$

-- 6. AFTER UPDATE on MARKS: Record Old_Value and New_Value in AUDIT_LOG
CREATE TRIGGER trg_marks_after_update
AFTER UPDATE ON MARKS
FOR EACH ROW
BEGIN
    INSERT INTO AUDIT_LOG (Action_Type, Table_Name, Record_ID, Old_Value, New_Value, Action_By)
    VALUES (
        'UPDATE',
        'MARKS',
        CONCAT('Marks_ID=', NEW.Marks_ID, ',Student=', NEW.Student_ID, ',Course=', NEW.Course_ID),
        CONCAT('IA1=', OLD.IA1_Marks, ',IA2=', OLD.IA2_Marks, ',IA3=', OLD.IA3_Marks, ',Assign=', OLD.Assignment_Marks),
        CONCAT('IA1=', NEW.IA1_Marks, ',IA2=', NEW.IA2_Marks, ',IA3=', NEW.IA3_Marks, ',Assign=', NEW.Assignment_Marks),
        COALESCE(@app_user, USER())
    );
END$$

-- 7. AFTER DELETE on ATTENDANCE: Record deletion in AUDIT_LOG
CREATE TRIGGER trg_attendance_after_delete
AFTER DELETE ON ATTENDANCE
FOR EACH ROW
BEGIN
    INSERT INTO AUDIT_LOG (Action_Type, Table_Name, Record_ID, Old_Value, New_Value, Action_By)
    VALUES (
        'DELETE',
        'ATTENDANCE',
        CONCAT('Student=', OLD.Student_ID, ',Course=', OLD.Course_ID, ',Date=', OLD.Attendance_Date),
        CONCAT('Status=', OLD.Status),
        NULL,
        COALESCE(@app_user, USER())
    );
END$$

DELIMITER ;

SHOW TRIGGERS;
