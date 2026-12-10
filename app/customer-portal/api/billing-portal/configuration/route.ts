import { appUrl } from "@/lib/app-url";
import { createDefaultConfiguration, loadDefaultConfiguration } from "@/app/customer-portal/portal";

/** Creates the account's portal configuration, once, from the "Crear el portal" button. */
export async function POST(request: Request) {
  const home = `${appUrl(request)}/customer-portal`;
  try {
    const { configuration } = await loadDefaultConfiguration();
    if (!configuration) {
      await createDefaultConfiguration();
    }
    return Response.redirect(home, 303);
  } catch (error) {
    console.error(`[billing-portal] could not create the portal configuration: ${error}`);
    return Response.redirect(`${home}?error=configuration`, 303);
  }
}
