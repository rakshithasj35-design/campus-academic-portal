import React from "react";
import StudentComponentMarksView from "./StudentComponentMarksView";

export default function StudentIA2Page() {
  return (
    <StudentComponentMarksView
      title="IA2 Marks"
      subtitle="Internal Assessment 2 marks across your enrolled courses"
      fieldKey="IA2_Marks"
      maxKey="IA2_Max"
    />
  );
}
