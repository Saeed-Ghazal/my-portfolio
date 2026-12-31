// What a contact message may hold. The form and the server share these rules;
// the server's check is the one that counts.
export const contactLimits = { name: 100, email: 254, message: 5000 } as const;

export type ContactField = keyof typeof contactLimits;
export type ContactMessage = Record<ContactField, string>;
export type ContactErrors = Partial<Record<ContactField, string>>;

const emailPattern = /^[^\s@,;:<>()"]+@[^\s@,;:<>()"]+\.[^\s@,;:<>()"]+$/;

export function checkContact(message: ContactMessage): ContactErrors {
  const errors: ContactErrors = {};
  if (!message.name) errors.name = "Enter your name.";
  if (!emailPattern.test(message.email))
    errors.email = "Enter an email address like name@example.com.";
  if (!message.message) errors.message = "Write a message.";
  for (const field of Object.keys(contactLimits) as ContactField[])
    if (message[field].length > contactLimits[field])
      errors[field] = `Use at most ${contactLimits[field]} characters.`;
  return errors;
}
