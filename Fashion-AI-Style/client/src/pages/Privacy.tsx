export default function Privacy() {
  return (
    <div className="min-h-screen bg-[#09090b] px-6 py-20 text-white">
      <div className="mx-auto max-w-4xl rounded-3xl border border-white/10 bg-white/5 p-8">
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="mt-4 text-white/70">
          We value your privacy and are committed to protecting your personal information.
        </p>
        <div className="mt-8 space-y-4 text-sm text-white/70">
          <p>
            We collect only the information needed to provide our style experience, such as your account details and preferences.
          </p>
          <p>
            Your information is used to personalize recommendations and improve our service. We do not sell your data to third parties.
          </p>
          <p>
            If you have any questions about this policy, please contact us through our contact page.
          </p>
        </div>
      </div>
    </div>
  );
}
