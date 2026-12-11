"""Configurable Internal Assessment (IA) marks helper.

Reads limits and calculation mode from `IA_SCHEME_CONFIG` so individual IA1,
IA2, IA3, and Assignment marks are kept separate and total IA marks are not
finalized until `Scheme_Confirmed = TRUE`.
"""

import database as db


def get_ia_scheme_config():
    """Fetch the active configurable IA scheme settings."""
    row = db.fetch_one(
        """
        SELECT Config_ID, IA1_Max, IA2_Max, IA3_Max, Assignment_Max,
               Formula_Type, Scaled_IA_Max, Scheme_Confirmed, Scheme_Notes, Updated_At
        FROM IA_SCHEME_CONFIG
        WHERE Config_ID = 1
        """
    )
    if not row:
        return {
            "Config_ID": 1,
            "IA1_Max": 30,
            "IA2_Max": 30,
            "IA3_Max": 30,
            "Assignment_Max": 20,
            "Formula_Type": "PENDING_CONFIRMATION",
            "Scaled_IA_Max": 30,
            "Scheme_Confirmed": False,
            "Scheme_Notes": "Pending official scheme confirmation.",
            "Updated_At": None,
        }
    row["Scheme_Confirmed"] = bool(row["Scheme_Confirmed"])
    return row


def compute_total_ia(ia1, ia2, ia3, assignment, scheme):
    """Compute total internal marks only when the official scheme is confirmed.

    Always returns a dictionary separating individual components from any
    calculated total.
    """
    confirmed = bool(scheme.get("Scheme_Confirmed"))
    formula = scheme.get("Formula_Type", "PENDING_CONFIRMATION")
    ia1_max = int(scheme.get("IA1_Max", 30))
    ia2_max = int(scheme.get("IA2_Max", 30))
    ia3_max = int(scheme.get("IA3_Max", 30))
    asg_max = int(scheme.get("Assignment_Max", 20))
    scaled_ia_max = int(scheme.get("Scaled_IA_Max", 30))

    if not confirmed or formula == "PENDING_CONFIRMATION":
        return {
            "total_ia_marks": None,
            "total_max_marks": None,
            "scheme_confirmed": False,
            "formula_type": formula,
            "total_status": "Pending Official Scheme Confirmation",
        }

    total_val = None
    total_max = None

    if formula == "BEST_TWO_AVG_PLUS_ASSIGNMENT":
        best_two_sum = ia1 + ia2 + ia3 - min(ia1, ia2, ia3)
        best_two_avg = best_two_sum / 2.0
        base_avg_max = (ia1_max + ia2_max) / 2.0
        scaled_ia = (best_two_avg * scaled_ia_max / base_avg_max) if base_avg_max > 0 else 0
        total_val = round(scaled_ia + assignment, 2)
        total_max = scaled_ia_max + asg_max
    elif formula == "ALL_THREE_AVG_PLUS_ASSIGNMENT":
        three_avg = (ia1 + ia2 + ia3) / 3.0
        base_avg_max = (ia1_max + ia2_max + ia3_max) / 3.0
        scaled_ia = (three_avg * scaled_ia_max / base_avg_max) if base_avg_max > 0 else 0
        total_val = round(scaled_ia + assignment, 2)
        total_max = scaled_ia_max + asg_max
    elif formula == "SUM_ALL":
        total_val = ia1 + ia2 + ia3 + assignment
        total_max = ia1_max + ia2_max + ia3_max + asg_max

    return {
        "total_ia_marks": total_val,
        "total_max_marks": total_max,
        "scheme_confirmed": True,
        "formula_type": formula,
        "total_status": "Finalized",
    }


def enrich_marks_row(row, scheme):
    """Attach scheme metadata and separate computed total fields to a marks row."""
    calc = compute_total_ia(
        int(row["IA1_Marks"]),
        int(row["IA2_Marks"]),
        int(row["IA3_Marks"]),
        int(row["Assignment_Marks"]),
        scheme,
    )
    return {
        **row,
        "IA1_Max": scheme["IA1_Max"],
        "IA2_Max": scheme["IA2_Max"],
        "IA3_Max": scheme["IA3_Max"],
        "Assignment_Max": scheme["Assignment_Max"],
        "Total_IA_Marks": calc["total_ia_marks"],
        "Total_Max_Marks": calc["total_max_marks"],
        "Scheme_Confirmed": calc["scheme_confirmed"],
        "Formula_Type": calc["formula_type"],
        "Total_Status": calc["total_status"],
    }
