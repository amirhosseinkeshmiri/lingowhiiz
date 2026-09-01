import type { CourseDescriptionDocument } from "../domain/course-rich-text";

export function CourseDescription({
  document,
}: {
  document: CourseDescriptionDocument;
}) {
  return (
    <div className="course-rich-text" dir="rtl">
      {document.blocks.map((block) => {
        const className = `course-rich-text__${block.size}${block.bold ? " course-rich-text__bold" : ""}`;
        if (block.type === "heading")
          return (
            <h3 className={className} key={block.id}>
              {block.text}
            </h3>
          );
        if (block.type === "paragraph")
          return (
            <p className={`${className} course-rich-text__body`} key={block.id}>
              {block.text}
            </p>
          );
        if (!("items" in block)) return null;
        const List = block.type === "bulletList" ? "ul" : "ol";
        return (
          <List
            className={`${className} course-rich-text__body`}
            key={block.id}
          >
            {block.items.map((item, index) => (
              <li key={`${block.id}-${index}`}>{item}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
