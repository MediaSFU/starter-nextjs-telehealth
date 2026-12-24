import { signLanguageSetting } from '../lib/sign-language';
import ClinicDesk from './ClinicDesk';

// Read SIGN_LANGUAGE when the page is opened, not when the app is built.
export const dynamic = 'force-dynamic';

export default function Page() {
  return <ClinicDesk signLanguage={signLanguageSetting()} />;
}
