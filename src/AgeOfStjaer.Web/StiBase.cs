namespace AgeOfStjaer.Web;

/// <summary>
/// Spillet ligger under en sti på portalens domæne (/spil/aos/). I drift fjerner Coolify stien, før værten ser adressen.
/// Sættes PathBase, gør værten det selv: så kan browsertesten køre spillet under stien, som det ligger live.
/// </summary>
public static class StiBase
{
    public static WebApplication UseStiBase(this WebApplication app, string? sti)
    {
        if (string.IsNullOrWhiteSpace(sti) || sti == "/") return app;

        app.UsePathBase(sti);
        // Klientens adresser er relative, så mappen skal ende på en skråstreg: /spil/aos sendes til /spil/aos/.
        app.Use((context, next) =>
        {
            var req = context.Request;
            if (!req.PathBase.HasValue || req.Path.HasValue) return next();
            context.Response.Redirect(req.PathBase + "/" + req.QueryString, permanent: false);
            return Task.CompletedTask;
        });
        // Ruterne (fx /healthz) skal findes efter, at stien er skåret af.
        app.UseRouting();
        return app;
    }
}
