const invitation = document.querySelector('.sample-editor-cta');
const dismiss = invitation.querySelector('button');
const dismissedKey = 'bagged.sampleEditorCtaDismissed';

try {
  invitation.hidden = sessionStorage.getItem(dismissedKey) === '1';
} catch {
  // Keep the link usable when browser storage is unavailable.
}

dismiss.hidden = false;
dismiss.addEventListener('click', () => {
  invitation.hidden = true;
  try {
    sessionStorage.setItem(dismissedKey, '1');
  } catch {
    // The current page still respects the dismissal.
  }
});
