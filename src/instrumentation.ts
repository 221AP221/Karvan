// Server UTC-də işləyir; tarixlər satıcı və müştəriyə Bakı vaxtı ilə göstərilməlidir.
export function register() {
  process.env.TZ = "Asia/Baku";
}
