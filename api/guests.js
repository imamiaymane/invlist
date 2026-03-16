export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({
      success: false,
      error: "Dashboard API ist nicht vollständig konfiguriert."
    });
  }

  try {
    const response = await fetch(
      `${process.env.SUPABASE_URL}/rest/v1/guests?select=id,name,email,phone&order=id.desc`,
      {
        headers: {
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        error: data.message || "Gästeliste konnte nicht geladen werden."
      });
    }

    return res.status(200).json({
      success: true,
      guests: Array.isArray(data) ? data : []
    });
  } catch (error) {
    console.error("Guests API error:", error);
    return res.status(500).json({
      success: false,
      error: "Unerwarteter Fehler beim Laden der Gästeliste."
    });
  }
}
