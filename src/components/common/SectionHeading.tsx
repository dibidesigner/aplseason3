interface SectionHeadingProps {
  title: string;
  description?: string;
  eyebrow?: string;
  id?: string;
}

export function SectionHeading({ title, description, eyebrow, id }: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="section-eyebrow">{eyebrow}</p>}
        <h2 id={id}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
    </div>
  );
}
