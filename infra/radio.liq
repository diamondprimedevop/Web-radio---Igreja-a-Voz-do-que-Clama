# Programação da rádio (Liquidsoap 2.x)
musicas   = playlist(mode="randomize", reload_mode="watch", "/audio/musicas")
pregacoes = playlist(mode="randomize", reload_mode="watch", "/audio/pregacoes")
vinhetas = playlist(reload_mode="watch", "/audio/vinhetas")

# Uma vinheta a cada quatro músicas; pregações das 6h às 7h e das 22h às 23h
musical = rotate(weights=[1, 4], [vinhetas, musicas])
auto = switch([({6h-7h or 22h-23h}, pregacoes), ({true}, musical)])

# Hora certa: toca /audio/horas/0.mp3 ... 23.mp3 no início de cada hora
def arquivo_hora() =
  request.create("/audio/horas/#{time.local().hour}.mp3")
end
hora = delay(3000., request.dynamic(arquivo_hora))
auto = switch([({0m-5m}, hora), ({true}, auto)])

# Ao vivo tem prioridade; 20 s de silêncio devolvem o ar ao AutoDJ
ao_vivo = input.harbor("ao_vivo", port=8005,
                       password=environment.get("HARBOR_PASSWORD"))
ao_vivo = blank.strip(max_blank=20., ao_vivo)

# Último recurso para o ar nunca ficar mudo
emergencia = single("/audio/emergencia.mp3")
radio = fallback(track_sensitive=false, [ao_vivo, auto, emergencia])
radio = mksafe(radio)

output.icecast(%mp3(bitrate=128), host="icecast", port=8000,
  password=environment.get("ICECAST_SOURCE_PASSWORD"),
  mount="/radio.mp3", name="Radio A Voz do que Clama", radio)
